# 온프레미스 배포

API, PostgreSQL, 백업을 Docker Compose로 한 서버에서 돌린다. 프론트(`mongmong.today`)는 Vercel에 있으므로 API는 HTTPS 도메인(`api.mongmong.today`)으로 공개되어야 한다.

## 처음 한 번

1. 서버에 Docker(Compose 포함)를 설치하고 이 레포의 `deploy` 폴더를 올린다.
2. `cp .env.example .env` 후 값을 채운다. `chmod 600 .env`.
3. 이미지가 비공개면 `read:packages` 토큰으로 `docker login ghcr.io`.
4. 실행한다. 컨테이너가 뜰 때 마이그레이션이 자동 적용된다.

   ```bash
   docker compose pull && docker compose up -d
   docker compose ps                                        # api가 healthy인지
   docker compose exec api node dist/scripts/seed-initial-data   # 질문 자리·캐릭터 종류·임시 아이템
   docker compose cp questions/import.csv api:/tmp/questions.csv
   docker compose exec api node dist/scripts/import-questions 1 /tmp/questions.csv   # 질문 365개
   ```

5. 리버스 프록시에서 API 도메인(`api.mongmong.today`)을 `127.0.0.1:4000`으로 보낸다. Caddy 예시:

   ```
   api.mongmong.today {
     reverse_proxy 127.0.0.1:4000
   }
   ```

   프록시가 Caddy 하나면 `TRUST_PROXY_HOPS=1`, 그 앞에 Cloudflare 프록시가 있으면 `2`. 숫자가 실제보다 크면 사용자가 IP를 속여 요청 제한을 피할 수 있다.
6. `https://api.mongmong.today/api/v1/health`가 `{"status":"ok"}`인지 확인한다.

## 새 버전 배포

`main`에 머지되면 CI가 이미지를 `latest`와 커밋 해시로 올린다.

```bash
docker compose pull api && docker compose up -d api
```

되돌리려면 `.env`의 `IMAGE_TAG`를 이전 커밋 해시로 바꾸고 다시 올린다. 마이그레이션은 되돌아가지 않으므로, 컬럼을 지우는 변경은 배포를 두 번으로 나눈다.

## 백업과 복구

`deploy/backups`에 요일별 덤프 7개가 돌아가며 남는다. **서버가 고장 나면 같이 사라지므로 다른 장비로도 복사해야 한다.**

```bash
# 복구 (기존 데이터를 덮어쓴다)
docker compose stop api
docker compose exec -T db sh -c 'pg_restore --clean --if-exists -U $POSTGRES_USER -d $POSTGRES_DB' < backups/mongmong-day1.dump
docker compose start api
```

## 운영 작업

DB 접속: `docker compose exec db sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB'`

```sql
-- 관리자 지정 (다시 로그인해야 적용된다)
UPDATE "user" SET role = 'admin' WHERE user_id = 1;
```

신고·공지·아이템·질문 문구·사용자 정지는 관리자로 로그인해 앱의 설정 → 관리자에서 처리한다.

질문을 한꺼번에 바꿀 때는 `deploy/questions/import.csv`를 고쳐 처음과 같은 명령으로 다시 넣는다. **관리자 화면에서 고친 문구도 파일 내용으로 덮어쓴다.** 언어별로 보기 좋은 파일은 같은 폴더의 `ko`·`en`·`ja`·`zh.csv`이고, 중국어는 앱이 지원하지 않아 `import.csv`에 없다.

## 푸시 알림

매일 20시(한국 시간)에 알림을 켰고 오늘 답장하지 않은 사람에게 보낸다. 키를 한 번 만들어 `.env`에 넣고 `docker compose up -d api`를 실행한다. 키를 바꾸면 모든 사용자가 알림을 다시 켜야 한다.

```bash
docker compose exec api node_modules/.bin/web-push generate-vapid-keys
```

`VAPID_SUBJECT`에는 `https://mongmong.today`를 넣는다(`.env.example`에 들어 있다). 비워 두면 앱 설정의 알림이 "준비 중"으로 보인다.

## 장애 알림

- 서버 오류와 백업 실패: 슬랙에서 Incoming Webhook을 만들어 `ERROR_WEBHOOK_URL`에 넣는다. 서버 오류는 10분에 한 번만 알린다. DB가 죽은 것도 헬스체크(30초마다)가 실패해 알려진다.
- 서버 자체가 꺼진 경우: 서버 안에서는 알릴 수 없다. UptimeRobot 같은 외부 서비스에 `https://api.mongmong.today/api/v1/health`를 등록한다.

## 환경변수

`deploy/.env.example` 참고. 빠지거나 약한 값이 있으면 서버가 뜨지 않고 이유를 출력한다(`src/common/validate-env.ts`).
