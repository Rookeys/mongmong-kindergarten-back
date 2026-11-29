import { TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { ErrorCode } from '../src/common/error-code';
import { LocaleType } from '../src/common/enums/locale-type.enum';
import { AuthService } from '../src/modules/auth/auth.service';
import { KakaoAuthService } from '../src/modules/auth/services/kakao-auth.service';
import { UserInvite } from '../src/modules/user/entities/user-invite.entity';
import { UserStatus } from '../src/modules/user/enums/user-status.enum';
import { UserService } from '../src/modules/user/user.service';
import { createTestModule, createUser } from './support/create-test-module';

describe('인증 토큰과 내 계정', () => {
  let moduleRef: TestingModule;
  let authService: AuthService;
  let userService: UserService;

  beforeAll(async () => {
    moduleRef = await createTestModule();
    authService = moduleRef.get(AuthService);
    userService = moduleRef.get(UserService);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function loginNewUser(): Promise<{
    userId: string;
    refreshToken: string;
  }> {
    const user = await createUser(moduleRef);
    const response = await authService.login(
      userService.mapUserToResponse(user),
    );
    return { userId: user.id, refreshToken: response.refreshToken };
  }

  /** 토큰을 갱신에 쓴 시각을 과거로 돌린다 */
  async function moveRotatedAtToPast(userId: string): Promise<void> {
    await moduleRef
      .get(DataSource)
      .query(
        `UPDATE refresh_token SET rotated_at = now() - interval '61 seconds' WHERE user_id = $1 AND rotated_at IS NOT NULL`,
        [userId],
      );
  }

  it('갱신하면 새 토큰을 주고, 이전 토큰은 60초가 지나면 못 쓴다', async () => {
    const { userId, refreshToken } = await loginNewUser();

    const refreshed = await authService.refresh(refreshToken);
    expect(refreshed.refreshToken).not.toBe(refreshToken);

    await moveRotatedAtToPast(userId);
    await expect(authService.refresh(refreshToken)).rejects.toMatchObject({
      code: ErrorCode.AUTH_REFRESH_TOKEN_INVALID,
    });
    await expect(
      authService.refresh(refreshed.refreshToken),
    ).resolves.toBeDefined();
  });

  it('같은 토큰으로 동시에 갱신하면 모두 성공하고 받은 토큰도 각각 쓸 수 있다', async () => {
    const { refreshToken } = await loginNewUser();

    const results = await Promise.all([
      authService.refresh(refreshToken),
      authService.refresh(refreshToken),
    ]);

    expect(results[0].refreshToken).not.toBe(results[1].refreshToken);
    for (const { refreshToken: nextToken } of results) {
      await expect(authService.refresh(nextToken)).resolves.toBeDefined();
    }
  });

  it('유예 시간 안에 다시 써도 유예가 늘어나지 않는다', async () => {
    const { userId, refreshToken } = await loginNewUser();
    const readRotatedAt = async (): Promise<Date> => {
      const rows: { rotated_at: Date }[] = await moduleRef
        .get(DataSource)
        .query(
          'SELECT rotated_at FROM refresh_token WHERE user_id = $1 AND rotated_at IS NOT NULL',
          [userId],
        );
      return rows[0].rotated_at;
    };

    await authService.refresh(refreshToken);
    const first = await readRotatedAt();
    await authService.refresh(refreshToken);

    expect(await readRotatedAt()).toEqual(first);
  });

  it('로그아웃하면 그 Refresh Token은 못 쓴다', async () => {
    const { refreshToken } = await loginNewUser();

    await authService.logout(refreshToken);

    await expect(authService.refresh(refreshToken)).rejects.toMatchObject({
      code: ErrorCode.AUTH_REFRESH_TOKEN_INVALID,
    });
  });

  it('탈퇴하면 모든 기기의 Refresh Token이 폐기된다', async () => {
    const { userId, refreshToken } = await loginNewUser();

    await authService.withdraw(userId);

    await expect(authService.refresh(refreshToken)).rejects.toMatchObject({
      code: ErrorCode.AUTH_REFRESH_TOKEN_INVALID,
    });
  });

  it('탈퇴하면 사용자에 묶인 기록이 모두 지워진다', async () => {
    const dataSource = moduleRef.get(DataSource);
    const { userId } = await loginNewUser();
    const friend = await createUser(moduleRef);
    await dataSource.query(
      `INSERT INTO user_invite (inviter_user_id, invitee_user_id, invite_code, reward_given_yn) VALUES ($1, $2, 'CODE', false)`,
      [friend.id, userId],
    );

    await authService.withdraw(userId);

    // user를 가리키는 모든 FK 컬럼을 DB에서 찾아 남은 행이 없는지 본다 (테이블이 늘어도 놓치지 않는다)
    const columns: { table_name: string; column_name: string }[] =
      await dataSource.query(
        `SELECT kcu.table_name, kcu.column_name
           FROM information_schema.referential_constraints rc
           JOIN information_schema.key_column_usage kcu USING (constraint_name)
           JOIN information_schema.constraint_column_usage ccu USING (constraint_name)
          WHERE ccu.table_name = 'user'`,
      );
    expect(columns.length).toBeGreaterThan(5);
    for (const { table_name, column_name } of columns) {
      const rows: unknown[] = await dataSource.query(
        `SELECT 1 FROM "${table_name}" WHERE "${column_name}" = $1`,
        [userId],
      );
      expect({ table_name, count: rows.length }).toEqual({
        table_name,
        count: 0,
      });
    }
    await expect(userService.findById(userId)).rejects.toMatchObject({
      code: ErrorCode.USER_NOT_FOUND,
    });
  });

  it('약관 동의는 처음 동의한 시각을 유지한다', async () => {
    const user = await createUser(moduleRef);
    expect(user.termsAgreedAt).toBeNull();

    await userService.agreeToTerms(user.id);
    const first = (await userService.findById(user.id)).termsAgreedAt;
    await userService.agreeToTerms(user.id);
    const second = (await userService.findById(user.id)).termsAgreedAt;

    expect(first).not.toBeNull();
    expect(second).toEqual(first);
  });

  it('설정은 보낸 필드만 바뀐다', async () => {
    const user = await createUser(moduleRef);

    const updated = await userService.updateSetting(user.id, {
      pushEnabled: false,
    });

    expect(updated).toEqual({
      localeType: LocaleType.KO,
      setLetterIsPrivate: true,
      setLetterIsPrivateSns: true,
      pushEnabled: false,
    });
  });

  it('탈퇴하면 같은 이메일로 다시 가입할 수 있다', async () => {
    const user = await createUser(moduleRef);
    const email = user.email as string;

    await authService.withdraw(user.id);
    const rejoined = await userService.create({
      email,
      password: 'password123',
      nickname: '재가입',
    });

    expect(rejoined.id).not.toBe(user.id);
    expect(rejoined.email).toBe(email);
  });

  it('카카오로 탈퇴한 뒤 다시 로그인하면 새 계정으로 가입된다', async () => {
    const kakaoAuthService = moduleRef.get(KakaoAuthService);
    jest
      .spyOn(kakaoAuthService, 'fetchUserProfile')
      .mockResolvedValue({ id: 770001 });
    const first = await authService.loginWithKakao('token');

    await authService.withdraw(first.user.id);
    const second = await authService.loginWithKakao('token');

    expect(second.user.id).not.toBe(first.user.id);
    expect(second.user.status).toBe(UserStatus.ACTIVE);
  });

  it('카카오 이메일이 이미 다른 계정에 있으면 이메일 없이 가입된다', async () => {
    const localUser = await createUser(moduleRef);
    const kakaoAuthService = moduleRef.get(KakaoAuthService);
    jest
      .spyOn(kakaoAuthService, 'fetchUserProfile')
      .mockResolvedValue({ id: 770002 });
    jest
      .spyOn(kakaoAuthService, 'extractEmail')
      .mockReturnValue(localUser.email);

    const response = await authService.loginWithKakao('token');

    expect(response.user.id).not.toBe(localUser.id);
    expect(response.user.email).toBeNull();
  });

  it('온보딩에서 초대 코드를 등록하면 첫 일지 때 보상 대기 상태가 되고, 두 번은 못 한다', async () => {
    const inviter = await createUser(moduleRef);
    const invitee = await createUser(moduleRef);

    await userService.registerInviteCode(invitee.id, inviter.myInviteCode);

    await expect(
      userService.registerInviteCode(invitee.id, inviter.myInviteCode),
    ).rejects.toMatchObject({ code: ErrorCode.INVITE_ALREADY_REGISTERED });
    await expect(
      userService.registerInviteCode(inviter.id, inviter.myInviteCode),
    ).rejects.toMatchObject({ code: ErrorCode.INVITE_CODE_INVALID });
    expect(
      await moduleRef.get(DataSource).getRepository(UserInvite).findOneBy({
        inviteeUserId: invitee.id,
      }),
    ).toMatchObject({ inviterUserId: inviter.id, rewardGivenYn: false });
  });
});
