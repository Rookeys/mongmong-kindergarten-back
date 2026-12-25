import { Injectable } from '@nestjs/common';
import { AppException } from '../../common/app-exception';
import { ErrorCode } from '../../common/error-code';
import { InjectRepository } from '@nestjs/typeorm';
import {
  And,
  DataSource,
  EntityManager,
  In,
  LessThan,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';
import { hasBannedWord } from '../../common/utils/has-banned-word.util';
import { isUniqueViolation } from '../../common/utils/is-unique-violation.util';
import { toKstDateString } from '../../common/utils/to-kst-date-string.util';
import { getPreviousLetterDates } from './utils/previous-letter-dates.util';
import { LocaleType } from '../../common/enums/locale-type.enum';
import {
  INVITE_REWARD_AMOUNT,
  LETTER_REWARD_AMOUNT,
  PAST_LETTER_COST,
  STREAK_DAYS,
  STREAK_REWARD_AMOUNT,
} from '../reward/constants/reward-amount.constants';
import { RewardHistory } from '../reward/entities/reward-history.entity';
import { RewardType } from '../reward/enums/reward-type.enum';
import { RewardService } from '../reward/reward.service';
import { RewardEntry } from '../reward/types/reward-entry.type';
import { QuestionService } from '../question/question.service';
import { User } from '../user/entities/user.entity';
import { UserBlock } from '../user/entities/user-block.entity';
import { UserInvite } from '../user/entities/user-invite.entity';
import { UserStatus } from '../user/enums/user-status.enum';
import { UserSetting } from '../user/entities/user-setting.entity';
import {
  CreateLetterReactionRequestDto,
  CreateLetterReportRequestDto,
  CreateLetterRequestDto,
  CreateLetterResponseDto,
  GetAiReplyResponseDto,
  GetLetterCalendarRequestDto,
  GetLetterCalendarResponseDto,
  GetLetterReactionResponseDto,
  GetLetterReportResponseDto,
  GetLetterResponseDto,
  GetLettersRequestDto,
  GetPublicLetterResponseDto,
  GetPublicLettersRequestDto,
  UpdateLetterRequestDto,
} from './dto';
import { AiReply } from './entities/ai-reply.entity';
import { Letter } from './entities/letter.entity';
import { LetterReaction } from './entities/letter-reaction.entity';
import { LetterReport } from './entities/letter-report.entity';
import { LetterReportStatus } from './enums/letter-report-status.enum';

const DEFAULT_LETTERS_TAKE = 20;

/**
 * 일지(편지) 서비스
 */
@Injectable()
export class LetterService {
  constructor(
    @InjectRepository(Letter)
    private readonly letterRepository: Repository<Letter>,
    @InjectRepository(AiReply)
    private readonly aiReplyRepository: Repository<AiReply>,
    @InjectRepository(LetterReaction)
    private readonly letterReactionRepository: Repository<LetterReaction>,
    @InjectRepository(LetterReport)
    private readonly letterReportRepository: Repository<LetterReport>,
    private readonly dataSource: DataSource,
    private readonly questionService: QuestionService,
    private readonly rewardService: RewardService,
  ) {}

  /**
   * 내 일지 목록을 조회한다.
   */
  async findAllByUser(
    userId: string,
    query: GetLettersRequestDto,
  ): Promise<GetLetterResponseDto[]> {
    const letters = await this.letterRepository.find({
      where: {
        userId,
        ...(query.questionId ? { questionId: query.questionId } : {}),
      },
      // 같은 질문의 이전 기록은 오래된 순으로 보여준다
      order: { letterDate: query.questionId ? 'ASC' : 'DESC' },
      take: query.take ?? DEFAULT_LETTERS_TAKE,
      skip: query.skip ?? 0,
    });
    return letters.map((letter) => this.mapLetterToResponse(letter));
  }

  /**
   * 휴게실: 같은 질문에 다른 사람이 쓴 공개 일지를 최신순으로 조회한다.
   * 내 일지, 비공개 일지, 내가 차단한 사용자의 일지, 신고가 인정된(resolved) 일지, 탈퇴·비활성 사용자의 일지는 제외한다.
   */
  async findPublic(
    userId: string,
    query: GetPublicLettersRequestDto,
  ): Promise<GetPublicLetterResponseDto[]> {
    const letters = await this.letterRepository
      .createQueryBuilder('letter')
      .innerJoin('letter.user', 'author', 'author.status = :activeStatus', {
        activeStatus: UserStatus.ACTIVE,
      })
      .where('letter.questionId = :questionId', {
        questionId: query.questionId,
      })
      .andWhere('letter.isPrivate = false')
      .andWhere('letter.userId != :userId', { userId })
      .andWhere(
        'letter.userId NOT IN (SELECT ub.blocked_user_id FROM user_block ub WHERE ub.blocker_user_id = :userId)',
      )
      .andWhere(
        'NOT EXISTS (SELECT 1 FROM letter_report lr WHERE lr.letter_id = letter.id AND lr.status = :resolvedStatus)',
        { resolvedStatus: LetterReportStatus.RESOLVED },
      )
      .orderBy('letter.createdDate', 'DESC')
      .take(query.take ?? DEFAULT_LETTERS_TAKE)
      .skip(query.skip ?? 0)
      .getMany();
    return letters.map((letter) => ({
      id: letter.id,
      questionId: letter.questionId,
      answer: letter.answer,
      createdDate: letter.createdDate,
    }));
  }

  /**
   * 월간 캘린더: 해당 월에 일지가 있는 날짜 목록을 조회한다.
   */
  async findCalendar(
    userId: string,
    query: GetLetterCalendarRequestDto,
  ): Promise<GetLetterCalendarResponseDto[]> {
    const toMonthStart = (year: number, month: number): string =>
      `${year}-${String(month).padStart(2, '0')}-01`;
    const isDecember = query.month === 12;
    const letters = await this.letterRepository.find({
      where: {
        userId,
        letterDate: And(
          MoreThanOrEqual(toMonthStart(query.year, query.month)),
          LessThan(
            toMonthStart(
              isDecember ? query.year + 1 : query.year,
              isDecember ? 1 : query.month + 1,
            ),
          ),
        ),
      },
      order: { letterDate: 'ASC' },
    });
    return letters.map((letter) => ({
      date: letter.letterDate,
      letterId: letter.id,
      mood: letter.mood,
    }));
  }

  /**
   * 내 일지를 부분 수정한다. 본문(answer)은 작성 당일(KST)에만 고칠 수 있다.
   * 공개 여부를 바꾸면 그 선택을 내 설정(set_letter_is_private(_sns))에도 저장해 다음 일지의 기본값으로 쓴다.
   */
  async update(
    userId: string,
    letterId: string,
    dto: UpdateLetterRequestDto,
  ): Promise<GetLetterResponseDto> {
    const letter = await this.letterRepository.findOneBy({
      id: letterId,
      userId,
    });
    if (!letter) {
      throw AppException.withTarget(ErrorCode.LETTER_NOT_FOUND, {
        letterId: letterId,
      });
    }
    if (
      dto.answer !== undefined &&
      toKstDateString(letter.createdDate) !== toKstDateString()
    ) {
      throw new AppException(ErrorCode.LETTER_EDIT_EXPIRED);
    }
    letter.answer = dto.answer ?? letter.answer;
    letter.mood = dto.mood ?? letter.mood;
    letter.isPrivate = dto.isPrivate ?? letter.isPrivate;
    letter.isPrivateSns = dto.isPrivateSns ?? letter.isPrivateSns;
    // 기분만 바꿀 때는 검사하지 않는다 (예전에 공개한 글도 고칠 수 있어야 한다)
    if (dto.answer !== undefined || dto.isPrivate !== undefined) {
      this.ensurePublishable(letter);
    }
    const savedLetter = await this.letterRepository.save(letter);
    await this.saveVisibilityAsDefault(userId, dto);
    return this.mapLetterToResponse(savedLetter);
  }

  /**
   * 내 일지 단건을 조회한다.
   */
  async findOneByUser(
    userId: string,
    letterId: string,
  ): Promise<GetLetterResponseDto> {
    const letter = await this.letterRepository.findOneBy({
      id: letterId,
      userId,
    });
    if (!letter) {
      throw AppException.withTarget(ErrorCode.LETTER_NOT_FOUND, {
        letterId: letterId,
      });
    }
    return this.mapLetterToResponse(letter);
  }

  /**
   * 일지를 작성한다. 질문은 letterDate(달력 날짜)로 정해지고 하루에 한 통만 쓸 수 있다.
   * - 오늘 일지: 작성 리워드 지급, 연속 작성 보상 확인
   * - 지난 날짜 일지: 리워드를 차감하고 작성 리워드는 주지 않는다
   * - 첫 일지라면 대기 중인 친구 초대 리워드를 지급한다
   */
  async create(
    userId: string,
    dto: CreateLetterRequestDto,
  ): Promise<CreateLetterResponseDto> {
    const today = toKstDateString();
    const letterDate = dto.letterDate ?? today;
    if (letterDate > today) {
      throw new AppException(ErrorCode.DATE_IN_FUTURE);
    }
    return this.dataSource.transaction(async (manager: EntityManager) => {
      // 잠금이 먼저여야 동시 요청의 두 번째가 첫 요청의 일지·리워드를 본다
      const user = await this.rewardService.lockUser(manager, userId);
      if (await manager.findOneBy(Letter, { userId, letterDate })) {
        throw AppException.withTarget(ErrorCode.LETTER_ALREADY_EXISTS, {
          letterDate,
        });
      }
      const question = await this.questionService.findByDate(
        user.questionSeriesId,
        letterDate,
      );
      const isToday = letterDate === today;
      if (!isToday) {
        this.rewardService.ensureSufficientBalance(user, PAST_LETTER_COST);
      }
      const isFirstLetter =
        (await manager.count(Letter, { where: { userId } })) === 0;
      // 공개 여부는 작성 뒤에 묻는다. 묻기 전에는 내 설정(마지막 선택)을 따른다
      const setting = await manager.findOneBy(UserSetting, { userId });
      // 직접 공개를 고르지 않았는데 공개할 수 없는 말이 있으면, 쓰기를 막지 않고 비공개로 저장한다
      const isPrivate =
        dto.isPrivate ??
        ((setting?.setLetterIsPrivate ?? true) || hasBannedWord(dto.answer));
      this.ensurePublishable({ isPrivate, answer: dto.answer });
      const letter = await manager.save(Letter, {
        userId,
        questionId: question.id,
        letterDate,
        answer: dto.answer,
        mood: dto.mood ?? null,
        isPrivate,
        isPrivateSns:
          dto.isPrivateSns ?? setting?.setLetterIsPrivateSns ?? true,
        localeType: dto.localeType ?? LocaleType.KO,
      });
      const rewards: RewardEntry[] = isToday
        ? [
            { type: RewardType.LETTER, amount: LETTER_REWARD_AMOUNT },
            ...((await this.isStreakRewardDue(manager, userId))
              ? [{ type: RewardType.STREAK, amount: STREAK_REWARD_AMOUNT }]
              : []),
          ]
        : [{ type: RewardType.PAST_LETTER, amount: -PAST_LETTER_COST }];
      const rewardAmount = await this.rewardService.applyRewards(
        manager,
        user,
        rewards,
      );
      if (isFirstLetter) {
        await this.grantPendingInviteReward(manager, user);
      }
      return { ...this.mapLetterToResponse(letter), rewardAmount };
    });
  }

  private async saveVisibilityAsDefault(
    userId: string,
    dto: UpdateLetterRequestDto,
  ): Promise<void> {
    const patch: Partial<
      Pick<UserSetting, 'setLetterIsPrivate' | 'setLetterIsPrivateSns'>
    > = {
      ...(dto.isPrivate !== undefined
        ? { setLetterIsPrivate: dto.isPrivate }
        : {}),
      ...(dto.isPrivateSns !== undefined
        ? { setLetterIsPrivateSns: dto.isPrivateSns }
        : {}),
    };
    if (Object.keys(patch).length === 0) {
      return;
    }
    await this.dataSource.getRepository(UserSetting).update({ userId }, patch);
  }

  /**
   * 오늘 일지로 연속 작성 보상을 받을 차례인지 확인한다.
   * 직전 (STREAK_DAYS - 1)일을 모두 썼고, 그 기간에 이미 받은 연속 보상이 없어야 한다.
   * 2월 29일은 질문이 없는 날이라 연속 계산에서 하루 무시한다.
   * (5일마다 반복 지급. 오늘 일지는 저장된 뒤에 호출된다)
   */
  private async isStreakRewardDue(
    manager: EntityManager,
    userId: string,
  ): Promise<boolean> {
    const previousDates = getPreviousLetterDates(
      toKstDateString(),
      STREAK_DAYS - 1,
    );
    const streakStartDate = previousDates[previousDates.length - 1];
    const previousLetterCount = await manager.count(Letter, {
      where: { userId, letterDate: In(previousDates) },
    });
    if (previousLetterCount < STREAK_DAYS - 1) {
      return false;
    }
    const recentStreakReward = await manager.findOne(RewardHistory, {
      where: {
        userId,
        type: RewardType.STREAK,
        createdDate: MoreThanOrEqual(
          new Date(`${streakStartDate}T00:00:00+09:00`),
        ),
      },
    });
    return !recentStreakReward;
  }

  private async grantPendingInviteReward(
    manager: EntityManager,
    invitee: User,
  ): Promise<void> {
    const pendingInvite = await manager.findOneBy(UserInvite, {
      inviteeUserId: invitee.id,
      rewardGivenYn: false,
    });
    if (!pendingInvite) {
      return;
    }

    // 초대한 사람 본인의 재화 요청과 겹쳐도 잔액이 유실되지 않도록 잠근다
    const inviter = await this.rewardService.lockUser(
      manager,
      pendingInvite.inviterUserId,
    );
    const inviteReward: RewardEntry[] = [
      { type: RewardType.INVITE, amount: INVITE_REWARD_AMOUNT },
    ];
    await this.rewardService.applyRewards(manager, inviter, inviteReward);
    await this.rewardService.applyRewards(manager, invitee, inviteReward);
    pendingInvite.rewardGivenYn = true;
    await manager.save(UserInvite, pendingInvite);
  }

  /**
   * 내 일지에 달린 AI 답장 목록을 조회한다.
   */
  async findAiReplies(
    userId: string,
    letterId: string,
  ): Promise<GetAiReplyResponseDto[]> {
    const letter = await this.letterRepository.findOneBy({
      id: letterId,
      userId,
    });
    if (!letter) {
      throw AppException.withTarget(ErrorCode.LETTER_NOT_FOUND, {
        letterId: letterId,
      });
    }
    const aiReplies = await this.aiReplyRepository.find({
      where: { letterId },
      order: { createdDate: 'ASC' },
    });
    return aiReplies.map((aiReply) => this.mapAiReplyToResponse(aiReply));
  }

  /**
   * AI 답장을 읽음 처리한다.
   */
  async markAiReplyAsRead(
    userId: string,
    aiReplyId: string,
  ): Promise<GetAiReplyResponseDto> {
    const aiReply = await this.aiReplyRepository.findOneBy({
      id: aiReplyId,
      letter: { userId },
    });
    if (!aiReply) {
      throw AppException.withTarget(ErrorCode.AI_REPLY_NOT_FOUND, {
        aiReplyId: aiReplyId,
      });
    }
    if (!aiReply.isRead) {
      aiReply.isRead = true;
      await this.aiReplyRepository.save(aiReply);
    }
    return this.mapAiReplyToResponse(aiReply);
  }

  /**
   * 편지에 반응(스티커)을 남긴다. 이미 반응을 남긴 경우 반응 유형을 갱신한다.
   */
  async addReaction(
    userId: string,
    letterId: string,
    dto: CreateLetterReactionRequestDto,
  ): Promise<GetLetterReactionResponseDto> {
    const letter = await this.findVisibleLetter(letterId, userId);
    // 연타해도 409 없이 마지막 반응으로 덮어쓴다 (letter_id, user_id 유니크)
    await this.letterReactionRepository.upsert(
      { letterId: letter.id, userId, reactionType: dto.reactionType },
      ['letterId', 'userId'],
    );
    const reaction = await this.letterReactionRepository.findOneByOrFail({
      letterId: letter.id,
      userId,
    });
    return this.mapReactionToResponse(reaction);
  }

  /**
   * 편지를 신고한다. 본인 일지는 신고할 수 없고, 같은 일지는 한 번만 신고할 수 있다.
   */
  async addReport(
    userId: string,
    letterId: string,
    dto: CreateLetterReportRequestDto,
  ): Promise<GetLetterReportResponseDto> {
    if (
      (await this.letterRepository.findOneBy({ id: letterId, userId })) !== null
    ) {
      throw new AppException(ErrorCode.LETTER_REPORT_OWN_LETTER);
    }
    const letter = await this.findVisibleLetter(letterId, userId);
    try {
      const created = await this.letterReportRepository.save({
        letterId: letter.id,
        reporterUserId: userId,
        reasonType: dto.reasonType ?? null,
        reasonDetail: dto.reasonDetail ?? null,
        status: LetterReportStatus.PENDING,
      });
      return this.mapReportToResponse(created);
    } catch (err) {
      // 한 사람은 같은 일지를 한 번만 신고한다 (letter_id, reporter_user_id 유니크). 연타도 여기로 온다
      if (isUniqueViolation(err)) {
        throw new AppException(ErrorCode.LETTER_REPORT_ALREADY_EXISTS);
      }
      throw err;
    }
  }

  /**
   * 이 일지를 쓴 사람을 차단한다. 휴게실은 익명이라 사용자 ID 대신 일지 ID로 차단한다. 이미 차단했으면 그대로 둔다.
   */
  async blockAuthor(userId: string, letterId: string): Promise<void> {
    const letter = await this.findVisibleLetter(letterId, userId);
    if (letter.userId === userId) {
      throw new AppException(ErrorCode.LETTER_BLOCK_OWN_LETTER);
    }
    await this.dataSource
      .getRepository(UserBlock)
      .upsert({ blockerUserId: userId, blockedUserId: letter.userId }, [
        'blockerUserId',
        'blockedUserId',
      ]);
  }

  /** 공개 일지에 공개할 수 없는 말이 있으면 막는다 */
  private ensurePublishable(letter: Pick<Letter, 'isPrivate' | 'answer'>) {
    if (!letter.isPrivate && hasBannedWord(letter.answer)) {
      throw new AppException(ErrorCode.LETTER_CONTENT_NOT_ALLOWED);
    }
  }

  /**
   * 본인 일지이거나 비공개가 아닌 일지를 조회한다. 그 외에는 존재를 숨긴다.
   */
  private async findVisibleLetter(
    letterId: string,
    userId: string,
  ): Promise<Letter> {
    const letter = await this.letterRepository.findOneBy({ id: letterId });
    if (!letter || (letter.isPrivate && letter.userId !== userId)) {
      throw AppException.withTarget(ErrorCode.LETTER_NOT_FOUND, {
        letterId: letterId,
      });
    }
    return letter;
  }

  private mapAiReplyToResponse(aiReply: AiReply): GetAiReplyResponseDto {
    return {
      id: aiReply.id,
      letterId: aiReply.letterId,
      content: aiReply.content,
      isRead: aiReply.isRead,
      createdDate: aiReply.createdDate,
    };
  }

  private mapReactionToResponse(
    reaction: LetterReaction,
  ): GetLetterReactionResponseDto {
    return {
      id: reaction.id,
      letterId: reaction.letterId,
      reactionType: reaction.reactionType,
      createdDate: reaction.createdDate,
    };
  }

  private mapReportToResponse(
    report: LetterReport,
  ): GetLetterReportResponseDto {
    return {
      id: report.id,
      letterId: report.letterId,
      reasonType: report.reasonType,
      reasonDetail: report.reasonDetail,
      status: report.status,
      createdDate: report.createdDate,
    };
  }

  private mapLetterToResponse(letter: Letter): GetLetterResponseDto {
    return {
      id: letter.id,
      questionId: letter.questionId,
      letterDate: letter.letterDate,
      answer: letter.answer,
      mood: letter.mood,
      isPrivate: letter.isPrivate,
      isPrivateSns: letter.isPrivateSns,
      localeType: letter.localeType,
      createdDate: letter.createdDate,
      updatedDate: letter.updatedDate,
    };
  }
}
