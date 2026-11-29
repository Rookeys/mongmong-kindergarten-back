/** 브라우저가 쓰는 알림 서버 (Chrome·삼성 인터넷, Firefox, Safari, Edge) */
const PUSH_SERVICE_HOSTS = [
  'fcm.googleapis.com',
  'push.services.mozilla.com',
  'push.apple.com',
  'notify.windows.com',
];

/**
 * 알림 서버 주소인지 확인한다.
 * 주소를 사용자가 보내므로, 서버가 내부망 같은 다른 곳으로 요청을 보내게 만들 수 없도록 막는다.
 */
export const isPushServiceUrl = (value: unknown): boolean => {
  if (typeof value !== 'string' || !URL.canParse(value)) {
    return false;
  }
  const { protocol, hostname, port, username } = new URL(value);
  return (
    protocol === 'https:' &&
    port === '' &&
    username === '' &&
    PUSH_SERVICE_HOSTS.some(
      (host) => hostname === host || hostname.endsWith(`.${host}`),
    )
  );
};
