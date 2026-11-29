/** 같은 장애로 알림이 쏟아지지 않게 10분에 한 번만 보낸다. 자세한 내용은 서버 로그에서 본다 */
const ALERT_INTERVAL_MS = 10 * 60 * 1000;

let lastSentAt = 0;

/**
 * 서버 오류를 슬랙(Incoming Webhook)으로 알린다. ERROR_WEBHOOK_URL이 없으면 아무것도 하지 않는다.
 * 사용자가 쓴 내용이 나가지 않도록 요청 주소와 오류 종류만 보낸다.
 */
export const sendErrorAlert = async (
  requestLine: string,
  errorName: string,
): Promise<void> => {
  const webhookUrl = process.env.ERROR_WEBHOOK_URL;
  if (!webhookUrl || Date.now() - lastSentAt < ALERT_INTERVAL_MS) {
    return;
  }
  lastSentAt = Date.now();
  await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: `[몽몽유치원] 서버 오류: ${requestLine} (${errorName})\n10분 동안 다시 알리지 않습니다. 로그를 확인하세요.`,
    }),
    signal: AbortSignal.timeout(5000),
  }).catch(() => {
    // 알림을 못 보내도 요청 처리에는 영향이 없어야 한다
  });
};
