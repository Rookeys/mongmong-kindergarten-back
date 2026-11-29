import { TestingModule } from '@nestjs/testing';
import { ErrorCode } from '../src/common/error-code';
import { LetterReportStatus } from '../src/modules/letter/enums/letter-report-status.enum';
import { LetterReportService } from '../src/modules/letter/letter-report.service';
import { LetterService } from '../src/modules/letter/letter.service';
import { UserStatus } from '../src/modules/user/enums/user-status.enum';
import { UserService } from '../src/modules/user/user.service';
import {
  createTestModule,
  createUser,
  seedQuestions,
} from './support/create-test-module';

describe('차단·금칙어·신고 상세', () => {
  let moduleRef: TestingModule;
  let letterService: LetterService;
  let userService: UserService;

  beforeAll(async () => {
    moduleRef = await createTestModule();
    await seedQuestions(moduleRef);
    letterService = moduleRef.get(LetterService);
    userService = moduleRef.get(UserService);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('차단하면 그 사람의 일지가 나에게만 안 보이고, 해제하면 다시 보인다', async () => {
    const writer = await createUser(moduleRef);
    const blocker = await createUser(moduleRef);
    const other = await createUser(moduleRef);
    const letter = await letterService.create(writer.id, {
      answer: '차단될 사람의 일지',
      isPrivate: false,
    });
    const findPublicIds = async (userId: string) =>
      (
        await letterService.findPublic(userId, {
          questionId: letter.questionId,
        })
      ).map((item) => item.id);

    await letterService.blockAuthor(blocker.id, letter.id);
    // 두 번 눌러도 오류 없이 한 번만 남는다
    await letterService.blockAuthor(blocker.id, letter.id);
    const blocks = await userService.findBlocks(blocker.id);

    expect(blocks).toHaveLength(1);
    expect(await findPublicIds(blocker.id)).not.toContain(letter.id);
    expect(await findPublicIds(other.id)).toContain(letter.id);

    // 남의 차단 기록은 지울 수 없다
    await expect(
      userService.removeBlock(other.id, blocks[0].id),
    ).rejects.toMatchObject({ code: ErrorCode.USER_BLOCK_NOT_FOUND });

    await userService.removeBlock(blocker.id, blocks[0].id);
    expect(await findPublicIds(blocker.id)).toContain(letter.id);
  });

  it('본인과 비공개 일지의 작성자는 차단할 수 없다', async () => {
    const writer = await createUser(moduleRef);
    const other = await createUser(moduleRef);
    const letter = await letterService.create(writer.id, {
      answer: '비공개 일지',
    });

    await expect(
      letterService.blockAuthor(writer.id, letter.id),
    ).rejects.toMatchObject({ code: ErrorCode.LETTER_BLOCK_OWN_LETTER });
    await expect(
      letterService.blockAuthor(other.id, letter.id),
    ).rejects.toMatchObject({ code: ErrorCode.LETTER_NOT_FOUND });
  });

  it('금칙어가 있는 일지는 비공개로만 쓸 수 있다', async () => {
    const writer = await createUser(moduleRef);
    const answer = '씨발 힘든 하루';

    await expect(
      letterService.create(writer.id, { answer, isPrivate: false }),
    ).rejects.toMatchObject({ code: ErrorCode.LETTER_CONTENT_NOT_ALLOWED });

    // 설정이 공개여도 쓰기는 막지 않고 비공개로 저장한다
    await userService.updateSetting(writer.id, { setLetterIsPrivate: false });
    const letter = await letterService.create(writer.id, { answer });
    expect(letter.isPrivate).toBe(true);

    await expect(
      letterService.update(writer.id, letter.id, { isPrivate: false }),
    ).rejects.toMatchObject({ code: ErrorCode.LETTER_CONTENT_NOT_ALLOWED });
    expect(
      (await letterService.findOneByUser(writer.id, letter.id)).isPrivate,
    ).toBe(true);

    await letterService.update(writer.id, letter.id, {
      answer: '좋은 하루',
      isPrivate: false,
    });
    await expect(
      letterService.update(writer.id, letter.id, { answer }),
    ).rejects.toMatchObject({ code: ErrorCode.LETTER_CONTENT_NOT_ALLOWED });
  });

  it('금칙어가 있는 이름은 쓸 수 없다', async () => {
    const user = await createUser(moduleRef);

    await expect(
      userService.update(user.id, { nickname: '병신' }),
    ).rejects.toMatchObject({ code: ErrorCode.NICKNAME_NOT_ALLOWED });
  });

  it('신고 목록에 일지 내용과 작성자가 담기고, 상태만 바뀐다', async () => {
    const letterReportService = moduleRef.get(LetterReportService);
    const writer = await createUser(moduleRef);
    const reporter = await createUser(moduleRef);
    const letter = await letterService.create(writer.id, {
      answer: '신고된 글',
      isPrivate: false,
    });
    const report = await letterService.addReport(reporter.id, letter.id, {});

    expect(
      await letterReportService.findAll({
        status: LetterReportStatus.PENDING,
      }),
    ).toEqual([
      expect.objectContaining({
        id: report.id,
        answer: '신고된 글',
        authorUserId: writer.id,
        authorNickname: writer.nickname,
        authorStatus: UserStatus.ACTIVE,
      }),
    ]);
    expect(
      await letterReportService.updateStatus(report.id, {
        status: LetterReportStatus.REJECTED,
      }),
    ).toMatchObject({ status: LetterReportStatus.REJECTED });
  });
});
