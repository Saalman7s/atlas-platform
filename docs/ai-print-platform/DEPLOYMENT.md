# AI Print Deployment

## 1) Prerequisites
- Docker and Docker Compose plugin
- A filled `.env.production` (copy from `.env.production.example`)
- `aip_db` database created in the same PostgreSQL instance used by Atlas core

## 2) Build and start production stack
```bash
cp .env.production.example .env.production
# edit values in .env.production

docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

## 3) Run Prisma migration/sync for AI Print API
**یادداشت:** API از schema مشترک `@prisma/ai-print-client` استفاده می‌کند. متغیر محیطی `AI_PRINT_DATABASE_URL` باید تنظیم شده باشد.

If you use migration files:
```bash
docker compose --env-file .env.production -f docker-compose.prod.yml exec ai-print-api \
  pnpm exec prisma migrate deploy --schema prisma/schema.prisma
```

If you prefer schema sync (non-migration environments):
```bash
docker compose --env-file .env.production -f docker-compose.prod.yml exec ai-print-api \
  pnpm exec prisma db push --schema prisma/schema.prisma
```

## 4) Verify health checks
```bash
curl -fsS http://localhost:4010/api/v1/health/live
curl -fsS http://localhost:4010/api/v1/health/ready
curl -fsS http://localhost:3004/api/health
```

## 5) Smoke test pipeline
```bash
bash services/ai-print-api/scripts/smoke-e2e.sh
```

Useful overrides:
```bash
API_BASE=http://localhost:4010 TOKEN=dev-token-default PROVIDER=standard \
  bash services/ai-print-api/scripts/smoke-e2e.sh
```

## 6) WordPress plugin wiring
- Open WordPress: `http://localhost:8090`
- Activate `AI Print Platform` plugin
- In plugin settings:
  - API URL: `http://ai-print-api:4010` (inside Docker)
  - API Token: same value as `AIPRINT_API_TOKEN`
  - Webhook Secret: same value as `AIPRINT_WEBHOOK_SECRET`
- Use shown webhook URL in tenant config (`webhookUrl`)

## 7) Operational notes
- Keep MinIO console private; only expose when needed (`9011`)
- Rotate `AIPRINT_API_TOKEN` and webhook secret before go-live
- Keep `AIPRINT_AI_PROVIDER_MOCK=false` in real production

## 8) Optional quality and backup scripts
Golden image pipeline check:
```bash
pnpm --filter @aipp/image-pipeline build
node services/ai-print-api/scripts/golden-image-check.js
```

PostgreSQL backup/restore for `aip_db`:
```bash
POSTGRES_PASSWORD='...' bash services/ai-print-api/scripts/postgres-backup.sh
POSTGRES_PASSWORD='...' bash services/ai-print-api/scripts/postgres-restore.sh ./backups/postgres/aip_db_YYYYMMDD_HHMMSS.sql.gz
```
