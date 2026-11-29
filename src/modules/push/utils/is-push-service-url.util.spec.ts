import { isPushServiceUrl } from './is-push-service-url.util';

describe('isPushServiceUrl', () => {
  it.each([
    'https://fcm.googleapis.com/fcm/send/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://web.push.apple.com/abc',
    'https://wns2-pn1p.notify.windows.com/w/?token=abc',
  ])('%s는 알림 서버다', (url) => {
    expect(isPushServiceUrl(url)).toBe(true);
  });

  it.each([
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://fcm.googleapis.com:8443/abc',
    'https://fcm.googleapis.com@127.0.0.1/abc',
    'https://fcm.googleapis.com.example.com/abc',
    'https://evilfcm.googleapis.com/abc',
    'https://127.0.0.1/abc',
    'https://db:5432/abc',
    'not-a-url',
    undefined,
  ])('%s는 막는다', (url) => {
    expect(isPushServiceUrl(url)).toBe(false);
  });
});
