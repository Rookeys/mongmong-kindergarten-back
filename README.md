# 몽몽유치원 백엔드

하루 한 질문에 답하는 일지(편지) 앱의 API 서버. NestJS 11 + PostgreSQL + TypeORM.

할 일은 프론트 레포(mongmong-kindergarten-front)의 `TODO.md` 하나로 관리한다.

## 문서

- [`docs/policy.md`](docs/policy.md): 서비스 정책
- [`docs/deploy.md`](docs/deploy.md): 온프레미스 배포, 백업, 운영 작업
- [`docs/architecture.md`](docs/architecture.md): 구조와 설계 근거, 동시 요청 처리 원칙, 삭제 규칙
- [`docs/error-codes.md`](docs/error-codes.md): 에러 응답 가이드와 API별 에러 코드
- Swagger(개발에서만): `http://localhost:4000/api-docs` (JSON: `/api-docs-json`)

## 시작하기

```bash
pnpm install
cp .env/.env.example .env/development.env   # DB 접속 정보, JWT_SECRET 채우기
createdb mongmong_kindergarten                # DB_DATABASE와 같은 이름
pnpm dev                                      # synchronize=true면 스키마 자동 생성
pnpm seed                                     # 임시 질문 365개(한/영/일) + 임시 아이템 + 캐릭터 종류 3종
pnpm import:questions 1 deploy/questions/import.csv   # 질문 365개 (임시 질문을 덮어쓴다)
```

- API 경로는 `/api/v1` 아래에 있다. 헬스체크: `GET /api/v1/health`
- 캐릭터 종류가 하나 이상 있어야 캐릭터를 만들 수 있다. `pnpm seed` 또는 관리자 API `POST /character-types`.
- 실제 질문은 관리자 API(`PUT /questions/series/:id/questions`)나 CSV로 넣는다: `pnpm import:questions <시리즈ID> <CSV 경로>` (형식: [`docs/samples/questions-sample.csv`](docs/samples/questions-sample.csv)).
- 관리자 API(아이템·공지·사용자·신고 처리·캐릭터 종류·질문 등록)는 `user.role = 'admin'`인 계정만 쓸 수 있다. 관리자 계정은 DB에서 직접 바꾼다.
- 셸 환경변수가 `.env` 파일보다 우선한다. 예: `DB_DATABASE=other_db pnpm dev`

## 테스트

```bash
pnpm test        # 서비스 단위 테스트 (DB 불필요)
pnpm test:e2e    # 실제 PostgreSQL에 붙는 테스트 (동시 요청, 토큰, 캐릭터, 신고, 질문 등록)
```

e2e는 매번 스키마를 지우고 다시 만든다. 개발 DB와 다른 DB를 쓴다.

```bash
createdb mongmong_kindergarten_test
```

접속 정보는 `TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_USERNAME`, `TEST_DB_PASSWORD`, `TEST_DB_DATABASE`로 바꿀 수 있다. 기본값은 `localhost:5432`, 현재 OS 사용자, 비밀번호 없음, `mongmong_kindergarten_test`.

## 주요 스크립트

| 스크립트 | 내용 |
|---|---|
| `pnpm dev` | 개발 서버 (watch) |
| `pnpm build` / `pnpm start:prod` | 빌드 / 운영 실행 |
| `pnpm seed` | 초기 데이터 (이미 있는 데이터는 건드리지 않음) |
| `pnpm migration:generate src/migrations/<이름>` | 엔티티 변경을 마이그레이션으로 만들기 (마이그레이션만 적용된 DB 기준) |
| `pnpm migration:run` | 마이그레이션 적용 |
| `pnpm import:questions <시리즈ID> <CSV>` | CSV 질문 일괄 입력 (`NODE_ENV`의 DB) |
| `pnpm lint` / `pnpm format` | ESLint / Prettier |
