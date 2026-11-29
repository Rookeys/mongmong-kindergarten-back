import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './modules/app/app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { API_GLOBAL_PREFIX } from './common/constants/api-global-prefix.constant';
import { Logger } from 'nestjs-pino';
import { toValidationException } from './common/validation-errors';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.useLogger(app.get(Logger));

  // 앞에 있는 리버스 프록시 수. 맞아야 요청 제한이 프록시가 아닌 실제 클라이언트 IP 기준으로 동작한다
  app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS ?? 0));

  // 재배포할 때 처리 중인 요청과 DB 연결을 정리하고 끝낸다
  app.enableShutdownHooks();

  // HTTPS가 없는 개발 서버에서도 Swagger UI가 뜨도록 http 요청을 https로 바꾸는 지시는 끈다
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: { upgradeInsecureRequests: null },
      },
    }),
  );

  // 두 값이 있는지는 validateEnv가 확인한다
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(','),
    methods: process.env.CORS_METHODS?.split(','),
    credentials: true,
  });

  app.setGlobalPrefix(API_GLOBAL_PREFIX);

  // 전역 유효성 검사 파이프 적용
  // whitelist: true - DTO에 정의되지 않은 속성은 자동으로 제거
  // forbidNonWhitelisted: true - DTO에 정의되지 않은 속성이 있으면 에러 발생
  // transform: true - 요청 데이터를 DTO 클래스 인스턴스로 자동 변환
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: toValidationException,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // API 문서는 운영에 공개하지 않는다
  if (process.env.NODE_ENV !== 'production') {
    setupSwagger(app);
  }

  app.useGlobalFilters(new HttpExceptionFilter());

  await app.listen(process.env.PORT ?? 4000);
}

function setupSwagger(app: NestExpressApplication): void {
  const config = new DocumentBuilder()
    .setTitle('몽몽유치원 API')
    .setDescription('JSON 구조 [링크](/api-docs-json)')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  // 클라이언트 코드젠 메서드명을 짧게: LetterController.findAll → letterFindAll
  const documentFactory = () =>
    SwaggerModule.createDocument(app, config, {
      operationIdFactory: (controllerKey: string, methodKey: string) =>
        controllerKey.charAt(0).toLowerCase() +
        controllerKey.slice(1).replace(/Controller$/, '') +
        methodKey.charAt(0).toUpperCase() +
        methodKey.slice(1),
    });

  // 문서 UI는 접두사 없이 /api-docs 유지 (스펙 내 경로는 전역 접두사 반영)
  SwaggerModule.setup('api-docs', app, documentFactory, {
    useGlobalPrefix: false,
  });
}

bootstrap().catch((error) => {
  console.error('Program exited with error:', error);
  process.exit(1);
});
