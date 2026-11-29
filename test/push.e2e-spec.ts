import { TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import webpush from 'web-push';
import { LocaleType } from '../src/common/enums/locale-type.enum';
import { toKstDateString } from '../src/common/utils/to-kst-date-string.util';
import { LetterService } from '../src/modules/letter/letter.service';
import { PushSubscription } from '../src/modules/push/entities/push-subscription.entity';
import { PushModule } from '../src/modules/push/push.module';
import { PushService } from '../src/modules/push/push.service';
import { toQuestionOrderNum } from '../src/modules/question/utils/to-question-order-num.util';
import { User } from '../src/modules/user/entities/user.entity';
import { UserStatus } from '../src/modules/user/enums/user-status.enum';
import { UserService } from '../src/modules/user/user.service';
import {
  createTestModule,
  createUser,
  seedQuestions,
} from './support/create-test-module';

describe('푸시 알림', () => {
  let moduleRef: TestingModule;
  let pushService: PushService;
  let userService: UserService;
  let dataSource: DataSource;
  // 2월 29일은 쉬는 날이라 보내지 않는다
  const isRestDay = toQuestionOrderNum(toKstDateString()) === null;
  const sendMock = jest.spyOn(webpush, 'sendNotification');

  const subscribe = (userId: string, name: string) =>
    pushService.subscribe(userId, {
      endpoint: `https://fcm.googleapis.com/fcm/send/${name}`,
      p256dh: 'key',
      auth: 'auth',
    });

  beforeAll(async () => {
    const vapidKeys = webpush.generateVAPIDKeys();
    moduleRef = await createTestModule(
      {
        VAPID_PUBLIC_KEY: vapidKeys.publicKey,
        VAPID_PRIVATE_KEY: vapidKeys.privateKey,
        VAPID_SUBJECT: 'https://example.com',
      },
      [PushModule],
    );
    await seedQuestions(moduleRef);
    pushService = moduleRef.get(PushService);
    userService = moduleRef.get(UserService);
    dataSource = moduleRef.get(DataSource);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('알림을 켰고 오늘 답장하지 않은 활성 사용자에게만 그 사람의 언어로 보낸다', async () => {
    if (isRestDay) return;
    const target = await createUser(moduleRef);
    const written = await createUser(moduleRef);
    const turnedOff = await createUser(moduleRef);
    const suspended = await createUser(moduleRef);
    await userService.updateSetting(target.id, { localeType: LocaleType.JA });
    await userService.updateSetting(turnedOff.id, { pushEnabled: false });
    await dataSource
      .getRepository(User)
      .update(suspended.id, { status: UserStatus.INACTIVE });
    await moduleRef.get(LetterService).create(written.id, { answer: '답장' });
    await subscribe(target.id, 'target');
    await subscribe(written.id, 'written');
    await subscribe(turnedOff.id, 'turned-off');
    await subscribe(suspended.id, 'suspended');
    sendMock.mockResolvedValue({ statusCode: 201, body: '', headers: {} });

    await pushService.sendDailyReminders();

    expect(sendMock).toHaveBeenCalledTimes(1);
    const [subscription, payload] = sendMock.mock.calls[0];
    expect(subscription.endpoint).toMatch(/\/target$/);
    expect(payload).toContain('今日の手紙');
  });

  it('없어진 구독은 지우고, 일시적인 실패면 남긴다', async () => {
    if (isRestDay) return;
    const user = await createUser(moduleRef);
    await subscribe(user.id, 'gone');
    await subscribe(user.id, 'busy');
    sendMock.mockImplementation((subscription) =>
      Promise.reject(
        new webpush.WebPushError(
          '실패',
          subscription.endpoint.endsWith('gone') ? 410 : 500,
          {},
          '',
          subscription.endpoint,
        ),
      ),
    );

    await pushService.sendDailyReminders();

    const remaining = await dataSource
      .getRepository(PushSubscription)
      .findBy({ userId: user.id });
    expect(remaining.map(({ endpoint }) => endpoint)).toEqual([
      expect.stringMatching(/busy$/),
    ]);
  });

  it('같은 기기는 마지막에 로그인한 계정의 것이 되고, 탈퇴하면 지워진다', async () => {
    const first = await createUser(moduleRef);
    const second = await createUser(moduleRef);
    const repository = dataSource.getRepository(PushSubscription);
    await subscribe(first.id, 'shared');
    await subscribe(second.id, 'shared');

    expect(await repository.countBy({ userId: first.id })).toBe(0);
    expect(await repository.countBy({ userId: second.id })).toBe(1);

    await dataSource.getRepository(User).delete(second.id);
    expect(await repository.countBy({ userId: second.id })).toBe(0);
  });
});
