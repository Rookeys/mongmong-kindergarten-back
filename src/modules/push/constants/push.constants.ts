import { LocaleType } from '../../../common/enums/locale-type.enum';

/** 매일 저녁 8시(한국 시간) */
export const REMINDER_CRON = '0 20 * * *';
export const REMINDER_TIME_ZONE = 'Asia/Seoul';

/** 기기가 꺼져 있으면 4시간까지만 기다린다. 다음 날 아침에 어제 알림이 오지 않게 한다 */
export const REMINDER_TTL_SECONDS = 4 * 60 * 60;

export const SEND_BATCH_SIZE = 50;

/** TODO: 임시 문구. 확정되면 바꾼다 (프론트 docs/designer-request.md) */
export const REMINDER_MESSAGES: Record<
  LocaleType,
  { title: string; body: string }
> = {
  [LocaleType.KO]: {
    title: '몽몽유치원',
    body: '오늘의 편지가 기다리고 있어요. 답장을 써 볼까요?',
  },
  [LocaleType.EN]: {
    title: 'Mongmong Kindergarten',
    body: "Today's letter is waiting for you. Shall we write back?",
  },
  [LocaleType.JA]: {
    title: 'モンモン幼稚園',
    body: '今日の手紙が待っています。お返事を書きませんか？',
  },
};
