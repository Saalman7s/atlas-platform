# فاز 6: Docker، Deployment و QA

## وضعیت انجام
فاز 6 برای استقرار production و QA عملیاتی انجام شد.

## تغییرات انجام‌شده

### 6.1 Dockerfile production برای AI Print API
- فایل جدید: `services/ai-print-api/Dockerfile`
- build چندمرحله‌ای با pnpm workspace:
  - build پکیج‌های `@aipp/*`
  - build پکیج `@atlas/wp`
  - `prisma generate`
  - build نهایی `@atlas/ai-print-api`

### 6.2 Docker Compose production نهایی
- فایل `docker-compose.prod.yml` کامل شد و شامل این سرویس‌هاست:
  - `etebar`, `payroll`, `ai-print`, `ai-print-api`
  - `db`, `redis`, `minio`
  - `wordpress-db` (MariaDB), `wordpress`
- healthcheck و restart policy برای سرویس‌های کلیدی تنظیم شد.
- env var های AI Print/WordPress/MinIO به `.env.production` منتقل شدند.

### 6.3 اصلاح زیرساخت dev برای WP
- `docker-compose.yml` اصلاح شد:
  - WordPress به `wordpress-db` (MariaDB) وصل شد.
  - وابستگی اشتباه WordPress به PostgreSQL حذف شد.
  - volume و healthcheck دیتابیس وردپرس اضافه شد.

### 6.4 QA و smoke test
- اسکریپت smoke test اضافه شد:
  - `services/ai-print-api/scripts/smoke-e2e.sh`
- flow کامل را بررسی می‌کند:
  - upload → order create → poll status → release HQ

### 6.5 مستندات deployment
- فایل جدید: `docs/ai-print-platform/DEPLOYMENT.md`
- شامل:
  - دستورات build/run
  - اجرای migration / db push
  - health checks
  - smoke test
  - اتصال WordPress plugin

## خروجی فاز 6
- استک AI Print برای production قابل استقرار است.
- مسیر QA پایه برای اعتبارسنجی end-to-end اضافه شد.
