# ✅ Payroll Deployment Checklist

## تغییرات انجام شده

### 1. اسکریپت‌های Deploy
- ✅ `scripts/deploy/deploy.sh` - اضافه شدن payroll migration
- ✅ `scripts/deploy/deploy.sh` - اضافه شدن payroll seed در حالت demo
- ✅ `scripts/seed-payroll.sh` - اسکریپت جدید برای seed مستقل payroll

### 2. مستندات
- ✅ `docs/payroll/DEPLOYMENT.md` - راهنمای کامل deployment

### 3. بررسی‌های انجام شده
- ✅ Typecheck پاس شد (`npx tsc --noEmit`)
- ✅ Prisma schema موجود است
- ✅ Migration اولیه موجود است
- ✅ Seed script موجود است
- ✅ Docker compose config شامل payroll است
- ✅ Build script شامل payroll است
- ✅ `.env.production` شامل متغیرهای payroll است

## دستورات Deploy (به ترتیب)

### روی ماشین لوکال (Build & Push)

```bash
# 1. Generate Prisma client
pnpm --filter @atlas/database db:generate:payroll

# 2. Build و push image
./scripts/deploy/turbo-build.sh payroll
```

### روی سرور Production

```bash
# 3. Pull, migrate و start
./scripts/deploy/deploy.sh all
```

> ⚠️ به‌روزرسانی: `scripts/seed-payroll.sh` (مرحله‌ی ۴ اصلی این چک‌لیست) یک‌بارمصرف بود و از آن زمان حذف شده — برای seed دیتای دمو از `./scripts/deploy/deploy.sh all reset-seed` استفاده کنید.

## کاربران پیش‌فرض

بعد از seed:
- Email: `aatilis@pars-hoonam.ir`
- Email: `zeynab.esfezari@pars-hoonam.ir`
- Password: `ParsHoonam@2025!Secure`

⚠️ **مهم**: بعد از اولین login، پسورد را تغییر دهید!

## دسترسی

- URL: `https://pars-hoonam.ir` (طبق PAYROLL_NEXTAUTH_URL)
- Port داخلی: `127.0.0.1:3013`

## بررسی وضعیت

```bash
# Health check
curl http://localhost:3013/

# Logs
docker logs atlas-payroll-prod -f

# Container status
docker ps | grep payroll
```

## نکات مهم

1. **Database**: `payroll_db` به صورت خودکار در PostgreSQL ایجاد می‌شود
2. **Migrations**: به صورت خودکار در entrypoint اجرا می‌شوند
3. **Redis**: برای session management استفاده می‌شود
4. **Backup**: قبل از deploy، حتماً backup بگیرید

## Rollback Plan

اگر مشکلی پیش آمد:

```bash
# Stop container
docker compose -f docker-compose.prod.yml --env-file .env.production stop payroll

# Restore database (اگر نیاز باشد) — dump را از MinIO (بک‌آپ scripts/backup/backup-postgres.sh) بگیرید و دستی psql/pg_restore کنید

# Start again
docker compose -f docker-compose.prod.yml --env-file .env.production start payroll
```

## مستندات کامل

برای جزئیات بیشتر: `docs/payroll/DEPLOYMENT.md`
