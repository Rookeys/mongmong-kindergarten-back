const ONE_MINUTE_MS = 60 * 1000;

/** 기본 요청 제한: IP당 1분에 120회 */
export const DEFAULT_THROTTLE = { ttl: ONE_MINUTE_MS, limit: 120 };

/** 비밀번호 로그인·가입처럼 대입 공격 대상이 되는 API: IP당 1분에 10회 */
export const AUTH_THROTTLE = { default: { ttl: ONE_MINUTE_MS, limit: 10 } };

/** 재화가 걸린 쓰기 API(광고 보상, 일지 작성): IP당 1분에 20회 */
export const REWARD_THROTTLE = { default: { ttl: ONE_MINUTE_MS, limit: 20 } };

/**
 * 카카오 로그인·토큰 갱신: IP당 1분에 600회.
 * 프론트 서버(next-auth)가 모든 사용자를 대신해 부르므로 IP가 몇 개로 모인다. 낮게 잡으면 사용자끼리 서로 막는다.
 * 토큰이 추측할 수 없는 값(카카오 토큰, 256비트 난수)이라 대입 공격 대상은 아니다.
 */
export const SERVER_AUTH_THROTTLE = {
  default: { ttl: ONE_MINUTE_MS, limit: 600 },
};
