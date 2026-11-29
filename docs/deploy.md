# 온프레미스 배포

API, PostgreSQL, 백업을 Docker Compose로 한 서버에서 돌린다. 프론트는 Vercel에 있으므로 API는 HTTPS 도메인으로 공개되어야 한다.

## 처음 한 번

1. 서버에 Docker(Compose 포함)를 설치하고 이 레포의 `deploy` 폴더를 올린다.
2. `cp .env.example .env` 후 값을 채운다. `chmod 600 .env`.
3. 이미지가 비공개면 `read:packages` 토큰으로 `docker login ghcr.io`.
4. 실행한다. 컨테이너가 뜰 때 마이그레이션이 자동 적용된다.

   ```bash
   docker compose pull && docker compose up -d
   docker compose ps                                        # api가 healthy인지
   docker compose exec api node dist/scripts/seed-initial-data   # 질문·캐릭터 종류·임시 아이템
   ```

5. 리버스 프록시에서 API 도메인을 `127.0.0.1:4000`으로 보낸다. Caddy 예시:

   ```
   api.example.com {
     reverse_proxy 127.0.0.1:4000
   }
   ```

   프록시가 Caddy 하나면 `TRUST_PROXY_HOPS=1`, 그 앞에 Cloudflare 프록시가 있으면 `2`. 숫자가 실제보다 크면 사용자가 IP를 속여 요청 제한을 피할 수 있다.
6. `https://<API 도메인>/api/v1/health`가 `{"status":"ok"}`인지 확인한다.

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
-- 처리하지 않은 신고 보기
SELECT r.*, l.answer FROM letter_report r JOIN letter l USING (letter_id) WHERE r.status IN ('pending', 'reviewing') ORDER BY 1;
```

실제 질문 365개를 넣을 때(임시 질문을 덮어쓴다):

```bash
docker compose cp questions.csv api:/tmp/questions.csv
docker compose exec api node dist/scripts/import-questions 1 /tmp/questions.csv
```

CSV 형식은 [`samples/questions-sample.csv`](samples/questions-sample.csv).

## 환경변수

`deploy/.env.example` 참고. 빠지거나 약한 값이 있으면 서버가 뜨지 않고 이유를 출력한다(`src/common/validate-env.ts`).
