# Payroll Deployment Guide

این راهنما مراحل کامل برای build، push و deploy اپلیکیشن Payroll را شرح می‌دهد.

## پیش‌نیازها

### 1. محیط لوکال (برای build)
- Node.js ≥ 22
- pnpm ≥ 9
- Docker & Docker Compose
- دسترسی به registry خصوصی: `registry.aatilis.ir`

### 2. سرور Production
- Docker & Docker Compose نصب شده
- دسترسی به registry خصوصی
- فایل `.env.production` با تنظیمات صحیح
- دیتابیس PostgreSQL (از طریق docker-compose.prod.yml)

## مراحل Deployment

### مرحله 1: بررسی و آماده‌سازی

```bash
# بررسی typecheck
cd apps/payroll
npx tsc --noEmit

# بررسی lint (اختیاری)
pnpm lint

# بازگشت به root
cd ../..
```

### مرحله 2: Generate Prisma Client

```bash
# Generate کردن Prisma client برای payroll
pnpm --filter @atlas/database db:generate:payroll
```

### مرحله 3: Build و Push Image

```bash
# Build و push فقط payroll
./scripts/deploy/turbo-build.sh payroll

# یا build و push همه سرویس‌ها
./scripts/deploy/turbo-build.sh all
```

این اسکریپت:
- Image را با `docker/prod/Dockerfile` می‌سازد
- از `APP_NAME=payroll` استفاده می‌کند
- Image را به `registry.aatilis.ir/atlas/payroll:latest` push می‌کند

### مرحله 4: Deploy روی سرور

روی سرور production:

```bash
# Pull کردن latest images
./scripts/deploy/deploy.sh pull

# اجرای migrations
./scripts/deploy/deploy.sh migrate

# Start کردن containers
./scripts/deploy/deploy.sh up

# یا همه مراحل با یک دستور
./scripts/deploy/deploy.sh all
```

### مرحله 5: Seed کردن دیتابیس (اولین بار)

> ⚠️ `scripts/seed-payroll.sh` (کاربران admin هاردکد) حذف شد — یک‌بارمصرف و مخصوص همان راه‌اندازی اولیه بود. برای seed کردن دیتای دمو از الگوی `./scripts/deploy/deploy.sh all reset-seed` استفاده کنید (شرح در [`scripts/README.md`](../../../scripts/README.md))، یا کاربر admin را مستقیماً از پنل/دیتابیس بسازید.

قبلاً این اسکریپت دو کاربر admin ایجاد می‌کرد:
- `aatilis@pars-hoonam.ir`
- `zeynab.esfezari@pars-hoonam.ir`

پسورد پیش‌فرض: `ParsHoonam@2025!Secure`

## بررسی وضعیت

```bash
# بررسی وضعیت containers
docker compose -f docker-compose.prod.yml --env-file .env.production ps

# بررسی logs
docker compose -f docker-compose.prod.yml --env-file .env.production logs payroll -f

# بررسی health
curl http://localhost:3013/
```

## متغیرهای محیطی مورد نیاز

در فایل `.env.production`:

```bash
# Database
PAYROLL_DATABASE_URL=postgresql://atlas:PASSWORD@db:5432/payroll_db

# NextAuth
NEXTAUTH_SECRET=your-64-char-secret
NEXTAUTH_URL=https://your-domain.com
PAYROLL_NEXTAUTH_URL=https://your-domain.com

# Redis
REDIS_URL=redis://:PASSWORD@redis:6379
REDIS_PASSWORD=your-redis-password

# SMS (اختیاری - برای ارسال فیش حقوقی)
SMS_API_KEY=your-sms-ir-api-key
SMS_TEMPLATE_ID=100000
SMS_LINE_NUMBER=your-line-number
```

## Port Mapping

در production:
- Payroll: `127.0.0.1:3013:3000`

برای دسترسی عمومی، از reverse proxy (nginx/caddy) استفاده کنید.

## Troubleshooting

### مشکل در migration

```bash
# بررسی وضعیت migrations
docker exec atlas-payroll-prod npx prisma migrate status \
  --schema /app/apps/payroll/prisma/schema.prisma

# Resolve کردن failed migrations
docker exec atlas-payroll-prod npx prisma migrate resolve \
  --rolled-back MIGRATION_NAME \
  --schema /app/apps/payroll/prisma/schema.prisma
```

### مشکل در build

```bash
# پاک کردن cache و rebuild
docker system prune -a
./scripts/deploy/turbo-build.sh payroll
```

### مشکل در seed

```bash
# اجرای مستقیم seed در container
docker exec atlas-payroll-prod node /app/seed.js
```

## دستورات مفید

```bash
# Restart کردن فقط payroll
docker compose -f docker-compose.prod.yml --env-file .env.production restart payroll

# Stop کردن همه سرویس‌ها
docker compose -f docker-compose.prod.yml --env-file .env.production down

# بررسی استفاده از منابع
docker stats atlas-payroll-prod

# دسترسی به shell container
docker exec -it atlas-payroll-prod sh
```

## Rollback

اگر نیاز به rollback دارید:

```bash
# Pull کردن نسخه قبلی (اگر tag دارید)
docker pull registry.aatilis.ir/atlas/payroll:previous-tag

# یا rebuild از commit قبلی
git checkout PREVIOUS_COMMIT
./scripts/deploy/turbo-build.sh payroll
./scripts/deploy/deploy.sh all
```

## یادداشت‌های امنیتی

1. **پسورد پیش‌فرض را تغییر دهید**: بعد از اولین login، حتماً پسورد کاربران را تغییر دهید
2. **NEXTAUTH_SECRET**: باید حداقل 32 کاراکتر و random باشد
3. **Database password**: از پسورد قوی استفاده کنید
4. **Redis password**: حتماً تنظیم شود
5. **Backup**: قبل از هر deployment، از دیتابیس backup بگیرید

## Backup و Restore

بک‌آپ شبانه‌ی `payroll_db` (همراه `etebar_db`, `aip_db`, `mizban_db`) به MinIO از طریق `scripts/backup/backup-postgres.sh` انجام می‌شود (زمان‌بندی با `scripts/deploy/setup-cron.sh`). برای restore دستی، dump مورد نظر را از bucket `atlas-backups` در MinIO بگیرید و با `pg_restore`/`psql` روی کانتینر `atlas-postgres-prod` اجرا کنید — جزئیات در [`scripts/README.md`](../../../scripts/README.md).
