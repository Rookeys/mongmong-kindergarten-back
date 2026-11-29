import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import webpush from 'web-push';
import { LocaleType } from '../../common/enums/locale-type.enum';
import { toKstDateString } from '../../common/utils/to-kst-date-string.util';
import { Letter } from '../letter/entities/letter.entity';
import { toQuestionOrderNum } from '../question/utils/to-question-order-num.util';
import { UserSetting } from '../user/entities/user-setting.entity';
import { UserStatus } from '../user/enums/user-status.enum';
import {
  REMINDER_CRON,
  REMINDER_MESSAGES,
  REMINDER_TIME_ZONE,
  REMINDER_TTL_SECONDS,
  SEND_BATCH_SIZE,
} from './constants/push.constants';
import { CreatePushSubscriptionRequestDto } from './dto';
import { PushSubscription } from './entities/push-subscription.entity';

/** 알림 서버가 "더 이상 없는 구독"이라고 알려주는 상태 코드 */
const GONE_STATUS_CODES = [404, 410];

type ReminderTarget = PushSubscription & { localeType: LocaleType };

/**
 * 웹 푸시 구독과 매일 알림
 */
@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);

  constructor(
    @InjectRepository(PushSubscription)
    private readonly subscriptionRepository: Repository<PushSubscription>,
    private readonly configService: ConfigService,
  ) {}

  /**
   * 프론트가 구독할 때 쓰는 공개키. 설정하지 않았으면 null이다.
   */
  getPublicKey(): string | null {
    return this.getVapidDetails()?.publicKey ?? null;
  }

  /**
   * 기기의 구독을 저장한다. 같은 기기에서 다른 계정으로 로그인하면 새 계정의 것이 된다.
   */
  async subscribe(
    userId: string,
    dto: CreatePushSubscriptionRequestDto,
  ): Promise<void> {
    await this.subscriptionRepository.upsert({ ...dto, userId }, ['endpoint']);
  }

  /**
   * 오늘 아직 답장하지 않은 사람에게 알림을 보낸다.
   * ponytail: 서버가 한 대일 때만 한 번씩 간다. 여러 대가 되면 별도 작업으로 뺀다.
   */
  @Cron(REMINDER_CRON, { timeZone: REMINDER_TIME_ZONE })
  async sendDailyReminders(): Promise<void> {
    const today = toKstDateString();
    const vapidDetails = this.getVapidDetails();
    // 2월 29일은 질문이 없는 날이다
    if (!vapidDetails || toQuestionOrderNum(today) === null) {
      return;
    }
    let sentCount = 0;
    let lastId = '0';
    for (;;) {
      const targets = await this.findReminderTargets(today, lastId);
      if (targets.length === 0) {
        break;
      }
      const results = await Promise.all(
        targets.map((target) => this.sendReminder(target, vapidDetails)),
      );
      sentCount += results.filter(Boolean).length;
      lastId = targets[targets.length - 1].id;
    }
    this.logger.log(`오늘의 편지 알림 ${sentCount}건 보냄`);
  }

  /**
   * 알림을 켰고 오늘 답장하지 않은 사용자의 구독을 나눠서 가져온다.
   */
  async findReminderTargets(
    today: string,
    lastId: string,
  ): Promise<ReminderTarget[]> {
    const subscriptions = await this.subscriptionRepository
      .createQueryBuilder('subscription')
      .innerJoinAndSelect(
        'subscription.user',
        'user',
        'user.status = :status',
        { status: UserStatus.ACTIVE },
      )
      .innerJoinAndMapOne(
        'subscription.setting',
        UserSetting,
        'setting',
        'setting.user_id = subscription.user_id AND setting.push_enabled',
      )
      .where({ id: MoreThan(lastId) })
      .andWhere(
        (query) =>
          `NOT EXISTS ${query
            .subQuery()
            .select('1')
            .from(Letter, 'letter')
            .where('letter.user_id = subscription.user_id')
            .andWhere('letter.letter_date = :today', { today })
            .getQuery()}`,
      )
      .orderBy('subscription.id', 'ASC')
      .take(SEND_BATCH_SIZE)
      .getMany();
    return (
      subscriptions as (PushSubscription & { setting: UserSetting })[]
    ).map((subscription) => ({
      ...subscription,
      localeType: subscription.setting.localeType,
    }));
  }

  private async sendReminder(
    target: ReminderTarget,
    vapidDetails: webpush.RequestOptions['vapidDetails'],
  ): Promise<boolean> {
    try {
      await webpush.sendNotification(
        {
          endpoint: target.endpoint,
          keys: { p256dh: target.p256dh, auth: target.auth },
        },
        JSON.stringify(REMINDER_MESSAGES[target.localeType]),
        { vapidDetails, TTL: REMINDER_TTL_SECONDS, timeout: 10_000 },
      );
      return true;
    } catch (error) {
      const statusCode =
        error instanceof webpush.WebPushError ? error.statusCode : undefined;
      if (statusCode && GONE_STATUS_CODES.includes(statusCode)) {
        await this.subscriptionRepository.delete(target.id);
      } else {
        this.logger.warn(
          `알림 전송 실패 (구독 ${target.id}): ${statusCode ?? String(error)}`,
        );
      }
      return false;
    }
  }

  private getVapidDetails() {
    const publicKey = this.configService.get<string>('VAPID_PUBLIC_KEY');
    const privateKey = this.configService.get<string>('VAPID_PRIVATE_KEY');
    const subject = this.configService.get<string>('VAPID_SUBJECT');
    return publicKey && privateKey && subject
      ? { publicKey, privateKey, subject }
      : null;
  }
}
