import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from 'nestjs-pino';
import { AuthModule } from '../auth/auth.module';
import { validateEnv } from '../../common/validate-env';
import { DEFAULT_THROTTLE } from '../../common/constants/throttle.constants';
import { CharacterModule } from '../character/character.module';
import { HealthModule } from '../health/health.module';
import { ItemModule } from '../item/item.module';
import { LetterModule } from '../letter/letter.module';
import { NoticeModule } from '../notice/notice.module';
import { PushModule } from '../push/push.module';
import { QuestionModule } from '../question/question.module';
import { RewardModule } from '../reward/reward.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env/${process.env.NODE_ENV || 'development'}.env`,
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: config.get<string>('DB_TYPE') as 'postgres',
        host: config.get<string>('DB_HOST'),
        port: config.get<number>('DB_PORT'),
        username: config.get<string>('DB_USERNAME'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_DATABASE'),
        autoLoadEntities: true,
        synchronize: config.get('synchronize') === 'true',
      }),
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        // 토큰이 로그에 남지 않게 한다
        redact: ['req.headers.authorization', 'req.headers.cookie'],
        // 헬스체크는 주기적으로 불려 로그만 늘린다
        autoLogging: { ignore: (req) => req.url?.endsWith('/health') ?? false },
      },
    }),
    // ponytail: IP 기준 인메모리 카운터. 서버가 여러 대가 되면 Redis 저장소로 바꾸기
    ThrottlerModule.forRoot([DEFAULT_THROTTLE]),
    ScheduleModule.forRoot(),
    HealthModule,
    QuestionModule,
    ItemModule,
    UserModule,
    AuthModule,
    LetterModule,
    CharacterModule,
    RewardModule,
    NoticeModule,
    PushModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
