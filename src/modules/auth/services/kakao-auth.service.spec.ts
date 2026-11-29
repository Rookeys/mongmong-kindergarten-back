import { ConfigService } from '@nestjs/config';
import { ErrorCode } from '../../../common/error-code';
import { KakaoAuthService } from './kakao-auth.service';

function createService(appId?: string): KakaoAuthService {
  return new KakaoAuthService(new ConfigService({ KAKAO_APP_ID: appId }));
}

function mockKakao(tokenAppId: number): jest.SpyInstance {
  return jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = input as string;
    const body = url.includes('access_token_info')
      ? { app_id: tokenAppId }
      : { id: 123 };
    return Promise.resolve(new Response(JSON.stringify(body)));
  });
}

describe('KakaoAuthService', () => {
  afterEach(() => jest.restoreAllMocks());

  it('우리 앱이 받은 토큰이면 프로필을 준다', async () => {
    mockKakao(1000);
    await expect(
      createService('1000').fetchUserProfile('token'),
    ).resolves.toEqual({ id: 123 });
  });

  it('다른 앱이 받은 토큰이면 거부하고 프로필도 조회하지 않는다', async () => {
    const fetchSpy = mockKakao(2000);
    await expect(
      createService('1000').fetchUserProfile('token'),
    ).rejects.toMatchObject({ code: ErrorCode.KAKAO_TOKEN_INVALID });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('KAKAO_APP_ID가 없으면(개발) 앱 검증을 건너뛴다', async () => {
    const fetchSpy = mockKakao(2000);
    await expect(createService().fetchUserProfile('token')).resolves.toEqual({
      id: 123,
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
