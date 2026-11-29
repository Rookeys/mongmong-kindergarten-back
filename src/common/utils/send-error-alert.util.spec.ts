import { sendErrorAlert } from './send-error-alert.util';

describe('sendErrorAlert', () => {
  const fetchMock = jest.spyOn(global, 'fetch');

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-11-29T00:00:00Z') });
    fetchMock.mockReset().mockRejectedValue(new Error('network'));
  });

  afterEach(() => {
    jest.useRealTimers();
    delete process.env.ERROR_WEBHOOK_URL;
  });

  it('주소가 없으면 보내지 않고, 있으면 10분에 한 번만 보내며 실패해도 오류를 던지지 않는다', async () => {
    await sendErrorAlert('GET /letters', 'Error');
    expect(fetchMock).not.toHaveBeenCalled();

    process.env.ERROR_WEBHOOK_URL = 'https://hooks.example.com';
    await sendErrorAlert('GET /letters', 'Error');
    await sendErrorAlert('GET /letters', 'Error');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(10 * 60 * 1000);
    await sendErrorAlert('GET /letters', 'Error');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
