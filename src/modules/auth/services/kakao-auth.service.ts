import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppException } from '../../../common/app-exception';
import { ErrorCode } from '../../../common/error-code';
import { KakaoUserProfile } from '../types/kakao-user-profile.type';

const KAKAO_USER_ME_URL = 'https://kapi.kakao.com/v2/user/me';
const KAKAO_TOKEN_INFO_URL = 'https://kapi.kakao.com/v1/user/access_token_info';

/**
 * 카카오 OAuth Access Token 검증 및 사용자 프로필 조회
 */
@Injectable()
export class KakaoAuthService {
  constructor(private readonly configService: ConfigService) {}

  /**
   * 카카오 Access Token으로 사용자 프로필을 조회한다.
   */
  async fetchUserProfile(kakaoAccessToken: string): Promise<KakaoUserProfile> {
    await this.ensureIssuedForOurApp(kakaoAccessToken);
    const kakaoUserProfile = await this.requestKakao<KakaoUserProfile>(
      KAKAO_USER_ME_URL,
      kakaoAccessToken,
    );
    if (!kakaoUserProfile.id) {
      throw new AppException(ErrorCode.KAKAO_PROFILE_UNAVAILABLE);
    }
    return kakaoUserProfile;
  }

  /**
   * 카카오 프로필에서 이메일을 추출한다.
   */
  extractEmail(kakaoUserProfile: KakaoUserProfile): string | null {
    return kakaoUserProfile.kakao_account?.email ?? null;
  }

  /**
   * 다른 카카오 앱이 받은 토큰으로는 로그인할 수 없게 한다.
   * KAKAO_APP_ID가 없으면 건너뛴다(개발용). 운영에서는 필수 환경변수다 (validateEnv).
   */
  private async ensureIssuedForOurApp(kakaoAccessToken: string): Promise<void> {
    const appId = this.configService.get<string>('KAKAO_APP_ID');
    if (!appId) {
      return;
    }
    const tokenInfo = await this.requestKakao<{ app_id: number }>(
      KAKAO_TOKEN_INFO_URL,
      kakaoAccessToken,
    );
    if (String(tokenInfo.app_id) !== appId) {
      throw new AppException(ErrorCode.KAKAO_TOKEN_INVALID);
    }
  }

  private async requestKakao<T>(
    url: string,
    kakaoAccessToken: string,
  ): Promise<T> {
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${kakaoAccessToken}`,
          'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
        },
      });
    } catch {
      throw new AppException(ErrorCode.KAKAO_UPSTREAM_ERROR);
    }
    if (response.status >= 500) {
      throw new AppException(ErrorCode.KAKAO_UPSTREAM_ERROR);
    }
    if (!response.ok) {
      throw new AppException(ErrorCode.KAKAO_TOKEN_INVALID);
    }
    return (await response.json()) as T;
  }
}
