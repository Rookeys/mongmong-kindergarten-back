import { NestFactory } from '@nestjs/core';
import { DataSource, EntityManager } from 'typeorm';
import { LocaleType } from '../common/enums/locale-type.enum';
import { AppModule } from '../modules/app/app.module';
import { CharacterType } from '../modules/character/entities/character-type.entity';
import { Item } from '../modules/item/entities/item.entity';
import { ItemType } from '../modules/item/enums/item-type.enum';
import { Question } from '../modules/question/entities/question.entity';
import { QuestionContent } from '../modules/question/entities/question-content.entity';
import { QuestionSeries } from '../modules/question/entities/question-series.entity';

const QUESTION_COUNT = 365;

const CHARACTER_NAMES = ['몽몽이', '햄몽이', '빼몽이'];

/** 질문 365개를 받기 전까지 쓰는 임시 문구. 실제 질문은 pnpm import:questions로 덮어쓴다 */
const TEMP_QUESTION: Record<LocaleType, (orderNum: number) => string> = {
  [LocaleType.KO]: (orderNum) => `${orderNum}번 질문`,
  [LocaleType.EN]: (orderNum) => `Question ${orderNum}`,
  [LocaleType.JA]: (orderNum) => `${orderNum}番の質問`,
};

/** 아이템 그림을 받기 전까지 쓰는 임시 이미지 (프론트 public 경로) */
const TEMP_ITEM_IMAGE_URL = '/assets/images/star.png';

const TEMP_ITEMS: Pick<Item, 'name' | 'itemType' | 'imageUrl' | 'cost'>[] = [
  { name: '임시 옷 1', itemType: ItemType.CLOTHES, cost: 10 },
  { name: '임시 옷 2', itemType: ItemType.CLOTHES, cost: 15 },
  { name: '임시 얼굴', itemType: ItemType.FACE, cost: 10 },
  { name: '임시 배경', itemType: ItemType.BACKGROUND, cost: 20 },
].map((item) => ({ ...item, imageUrl: TEMP_ITEM_IMAGE_URL }));

/**
 * 빈 DB에 서비스가 돌아가는 데 필요한 초기 데이터를 넣는다. 여러 번 실행해도 이미 있는 데이터는 건드리지 않는다.
 * - 시리즈가 없으면 기본 시리즈를 만들고, 첫 시리즈에 order_num 1~365 질문과 한/영/일 임시 문구를 채운다
 * - 아이템이 하나도 없으면 임시 아이템 4개를 넣는다
 * - 캐릭터 종류 몽몽이·햄몽이·빼몽이가 없으면 넣는다 (캐릭터를 만들려면 하나 이상 필요)
 */
async function seedInitialData(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error'],
  });
  await app.get(DataSource).transaction(async (manager) => {
    await seedQuestions(manager);
    await seedItems(manager);
    await seedCharacterTypes(manager);
  });
  await app.close();
}

async function seedQuestions(manager: EntityManager): Promise<void> {
  const [existingSeries] = await manager.find(QuestionSeries, {
    order: { id: 'ASC' },
    take: 1,
  });
  const series =
    existingSeries ??
    (await manager.save(QuestionSeries, { title: '기본 질문' }));
  const orderNums = Array.from({ length: QUESTION_COUNT }, (_, i) => i + 1);
  await manager
    .createQueryBuilder()
    .insert()
    .into(Question)
    .values(
      orderNums.map((orderNum) => ({ questionSeriesId: series.id, orderNum })),
    )
    .orIgnore()
    .execute();
  const questions = await manager.findBy(Question, {
    questionSeriesId: series.id,
  });
  await manager
    .createQueryBuilder()
    .insert()
    .into(QuestionContent)
    .values(
      questions.flatMap((question) =>
        Object.values(LocaleType).map((localeType) => ({
          questionId: question.id,
          localeType,
          content: TEMP_QUESTION[localeType](question.orderNum),
        })),
      ),
    )
    .orIgnore()
    .execute();
  console.log(`질문: 시리즈 ${series.id}에 ${questions.length}개`);
}

async function seedCharacterTypes(manager: EntityManager): Promise<void> {
  await manager
    .createQueryBuilder()
    .insert()
    .into(CharacterType)
    .values(CHARACTER_NAMES.map((name) => ({ name })))
    .orIgnore()
    .execute();
  console.log(`캐릭터 종류: ${CHARACTER_NAMES.join(', ')}`);
}

async function seedItems(manager: EntityManager): Promise<void> {
  if ((await manager.count(Item)) > 0) {
    console.log('아이템: 이미 있어서 건너뜀');
    return;
  }
  await manager.save(Item, TEMP_ITEMS);
  console.log(`아이템: ${TEMP_ITEMS.length}개 추가`);
}

seedInitialData().catch((error) => {
  console.error('초기 데이터 입력 실패:', error);
  process.exit(1);
});
