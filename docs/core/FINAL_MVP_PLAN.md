# پلن نهایی آماده‌سازی Atlas Platform برای Deploy روی سرور

> این فایل لیست دقیق مشکلات ساختاری و کارهای باقی‌مانده برای رساندن پلتفرم به حالت production-ready است.
> هر بخش یک تسک مستقل است که می‌تواند توسط یک agent اجرایی انجام شود.
> **اولویت**: بالا → پایین

---

## ۱. جداسازی دیتابیس‌ها (بحرانی 🔴)

**مشکل**: etebar و payroll هر دو به یک دیتابیس `atlas` وصل هستند و یک Prisma schema مشترک دارند (`packages/core/database/prisma/schema.prisma`). این باعث می‌شود backup/restore مستقل ممکن نباشد و تداخل مدل‌ها رخ دهد. در مقابل، ai-print-api به‌درستی دیتابیس مجزای `aip_db` دارد.

**کار لازم**:
- [ ] یک اسکریپت init برای PostgreSQL بسازید: `docker/postgres/init-databases.sh`
  - ایجاد خودکار دیتابیس‌ها: `etebar_db`, `payroll_db`, `aip_db`
  - Grant permissions به user `atlas` روی هر سه
- [ ] Volume mount این اسکریپت در `docker-entrypoint-initdb.d` سرویس db در هر دو compose file
- [ ] Prisma schema مشترک را به دو schema مجزا تقسیم کنید:
  - `packages/core/database/prisma/etebar.prisma` → مدل‌های اعتبار (Organization, Personnel, Supplier, Contract, CreditRequest, Introduction, Installment, Expense, Promotion, ...)
  - `packages/core/database/prisma/payroll.prisma` → مدل‌های فیش حقوقی (PayrollContract, PayrollPersonnel, Payslip, OTP)
  - مدل‌های مشترک (User, Notification, SystemSetting, ActivityLog) در هر دو schema تکرار شوند یا به یک schema سوم `shared.prisma` منتقل شوند
- [ ] هر app باید `DATABASE_URL` مجزا داشته باشد:
  - etebar: `postgresql://atlas:PASSWORD@db:5432/etebar_db`
  - payroll: `postgresql://atlas:PASSWORD@db:5432/payroll_db`
  - ai-print-api: `postgresql://atlas:PASSWORD@db:5432/aip_db` (بدون تغییر)
- [ ] `docker-compose.yml` و `docker-compose.prod.yml` را بروزرسانی کنید
- [ ] `.env.development`, `.env.production.example` را بروزرسانی کنید
- [ ] `packages/core/database/src/index.ts` را بررسی کنید — ممکن است به دو client مجزا نیاز باشد
- [ ] seed و migration scripts را برای هر schema جدا بروزرسانی کنید
- [ ] `docker/dev/entrypoint.sh` را آپدیت کنید — migration هر app برای schema خودش
- [ ] `docker/prod/entrypoint.sh` را آپدیت کنید — فقط etebar نباید migration بزند، هر app مسئول migration خودش باشد

**تست**: هر سه دیتابیس مستقل کار کنند، backup جداگانه ممکن باشد.

---

## ۲. ایجاد اسکریپت init دیتابیس‌ها (بحرانی 🔴)

**مشکل**: PostgreSQL فقط `POSTGRES_DB` (یعنی `atlas`) را خودکار می‌سازد. دیتابیس `aip_db` باید دستی ساخته شود. با جداسازی دیتابیس‌ها (تسک ۱)، `etebar_db` و `payroll_db` هم باید ساخته شوند.

**کار لازم**:
- [ ] فایل `docker/postgres/init-databases.sh`:
```bash
#!/bin/bash
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  CREATE DATABASE etebar_db;
  CREATE DATABASE payroll_db;
  CREATE DATABASE aip_db;
  GRANT ALL PRIVILEGES ON DATABASE etebar_db TO $POSTGRES_USER;
  GRANT ALL PRIVILEGES ON DATABASE payroll_db TO $POSTGRES_USER;
  GRANT ALL PRIVILEGES ON DATABASE aip_db TO $POSTGRES_USER;
EOSQL
```
- [ ] در `docker-compose.yml` و `docker-compose.prod.yml` سرویس `db`:
```yaml
volumes:
  - postgres_data:/var/lib/postgresql/data
  - ./docker/postgres:/docker-entrypoint-initdb.d:ro
```

---

## ۳. Health endpoint برای Next.js app ها (بحرانی 🔴)

**مشکل**: `docker-compose.prod.yml` برای etebar, payroll, ai-print دارای healthcheck `wget -qO- http://localhost:3000/api/health` است، اما هیچ‌کدام از Next.js app ها endpoint `/api/health` ندارند. در نتیجه container ها در production همیشه unhealthy خواهند بود.

**کار لازم**:
- [ ] فایل `apps/etebar/app/api/health/route.ts` بسازید:
```ts
import { NextResponse } from 'next/server'
export async function GET() {
  return NextResponse.json({ status: 'ok', app: 'etebar' })
}
```
- [ ] همین فایل را برای `apps/payroll/app/api/health/route.ts` و `apps/ai-print/app/api/health/route.ts` بسازید
- [ ] اختیاری: بررسی اتصال DB در health endpoint

---

## ۴. متغیرهای محیطی production ناقص (بالا 🟠)

**مشکل**: `NEXTAUTH_SECRET` در `.env.production` و `.env.production.example` تعریف نشده. بدون آن، NextAuth در production کار نخواهد کرد.

**کار لازم**:
- [ ] `NEXTAUTH_SECRET=replace-with-64-char-random-string` را به `.env.production.example` اضافه کنید
- [ ] متغیرهای زیر هم باید اضافه شوند:
  - `ETEBAR_DATABASE_URL` (پس از جداسازی DB)
  - `PAYROLL_DATABASE_URL` (پس از جداسازی DB)
- [ ] مقادیر placeholder مربوط به `example.com` را مستند کنید که باید با دامنه واقعی جایگزین شوند

---

## ۵. نام‌گذاری ناسازگار پکیج etebar (متوسط 🟡)

**مشکل**: پکیج etebar نامش `"etebar"` است ولی payroll و ai-print از الگوی `"@atlas/payroll"` و `"@atlas/ai-print"` استفاده می‌کنند. این ناسازگاری در scripts و فیلتر pnpm گیج‌کننده است.

**کار لازم**:
- [ ] نام پکیج etebar را به `@atlas/etebar` تغییر دهید در `apps/etebar/package.json`
- [ ] `package.json` ریشه: اسکریپت‌های `dev:etebar` و `build:etebar` را آپدیت کنید
- [ ] بررسی کنید Dockerfile prod با `APP_NAME=etebar` هنوز کار می‌کند (pnpm filter هم با نام دایرکتوری کار می‌کند)

---

## ۶. Reverse Proxy / SSL (بالا 🟠)

**مشکل**: هیچ reverse proxy (nginx/traefik/caddy) در پروژه وجود ندارد. بدون آن، SSL termination و routing چندین app روی یک سرور ممکن نیست.

**کار لازم**:
- [ ] یک سرویس reverse proxy به `docker-compose.prod.yml` اضافه کنید (پیشنهاد: Traefik یا Caddy)
- [ ] routing بر اساس دامنه:
  - `etebar.yourdomain.com` → etebar:3000
  - `payroll.yourdomain.com` → payroll:3000
  - `ai-print.yourdomain.com` → ai-print:3000
  - `api.ai-print.yourdomain.com` → ai-print-api:4010
  - `wp.yourdomain.com` → wordpress:80
  - `minio.yourdomain.com` → minio:9001
- [ ] SSL با Let's Encrypt (auto-renew)
- [ ] حذف port mapping مستقیم (3002, 3003, 3004, 4010, 8090, 9011) از compose — فقط proxy port 80/443 باز باشد

---

## ۷. Dockerfile production برای ai-print-api بهینه نیست (متوسط 🟡)

**مشکل**: Dockerfile فعلی کل `/app` را از builder به runner کپی می‌کند (شامل source, node_modules کامل, ...). خروجی image بسیار بزرگ خواهد بود.

**کار لازم**:
- [ ] فقط `dist/`, `prisma/`, `node_modules` (pruned) و `package.json` را به runner stage کپی کنید
- [ ] از `pnpm deploy --prod` یا `pnpm prune --prod` استفاده کنید
- [ ] یک entrypoint بسازید که قبل از start، `prisma migrate deploy` اجرا کند

---

## ۸. پکیج‌های خالی nestjs و s3 (کم 🟢)

**مشکل**: `packages/core/nestjs/` و `packages/core/s3/` فقط دایرکتوری خالی `src/` دارند — نه `package.json`، نه کد. در OVERVIEW.md به عنوان پکیج مشترک هسته معرفی شده‌اند اما پیاده‌سازی نشده‌اند.

**کار لازم**:
- [ ] اگر فعلاً استفاده نمی‌شوند، دایرکتوری‌ها را حذف کنید تا پروژه تمیز باشد
- [ ] یا: حداقل یک `package.json` با نام و `src/index.ts` خالی بگذارید تا برای آینده آماده باشند
- [ ] **نکته**: فعلاً ai-print-api مستقیماً از minio client استفاده می‌کند — وقتی app دومی نیاز به S3 داشت، `@atlas/s3` پیاده‌سازی شود

---

## ۹. امنیت: بستن پورت‌های داخلی در production (بالا 🟠)

**مشکل**: در `docker-compose.prod.yml`، MinIO Console (9011) و WordPress (8090) مستقیماً روی host باز هستند. Redis و PostgreSQL بدون رمز یا فقط با رمز ساده در شبکه Docker هستند.

**کار لازم**:
- [ ] پورت‌های 9011 و 8090 را حذف کنید — فقط از طریق reverse proxy دسترسی داشته باشند
- [ ] Redis را با password تنظیم کنید: `redis-server --requirepass ${REDIS_PASSWORD}`
- [ ] PostgreSQL فقط از شبکه داخلی docker قابل دسترسی باشد (بدون port روی host)
- [ ] MinIO credentials را از default تغییر دهید (در example موجود است ولی باید enforce شود)

---

## ۱۰. Backup و Restore (متوسط 🟡)

**مشکل**: اسکریپت‌های backup فقط برای ai-print-api وجود دارد (`services/ai-print-api/scripts/postgres-backup.sh`). برای etebar و payroll اسکریپتی نیست.

**کار لازم**:
- [ ] یک اسکریپت مرکزی backup بسازید: `scripts/backup-all.sh`
  - Dump هر سه دیتابیس جداگانه
  - Backup MinIO data
  - Backup WordPress files + MariaDB
  - Backup Redis (RDB snapshot)
- [ ] اسکریپت restore مربوطه: `scripts/restore.sh`
- [ ] Cron job برای backup خودکار روزانه

---

## ۱۱. CI/CD و اتصال به Gitea (متوسط 🟡)

**مشکل**: فعلاً هیچ pipeline ای برای deploy خودکار وجود ندارد. فایل `.github/` وجود دارد اما برای Gitea نیست.

**کار لازم**:
- [ ] فایل `.gitea/workflows/deploy.yml` بسازید (یا Gitea Actions equivalent)
- [ ] Workflow: push to main → build images → deploy to server via SSH
- [ ] مستندسازی: چگونه remote Gitea را تنظیم کنیم
- [ ] **این تسک بعد از موفقیت deploy دستی انجام شود**

---

## ۱۲. پاک‌سازی فایل‌های اضافی (کم 🟢)

**کار لازم**:
- [ ] `services/ai-print-api/dist/` باید در `.gitignore` باشد (الان track شده؟)
- [ ] `.next/` در `apps/ai-print/` نباید track شود
- [ ] `packages/ai-print/class-transformer/` و `packages/ai-print/libphonenumber-js/` — آیا استفاده می‌شوند؟ اگر نه حذف شوند
- [ ] `vendor/metronic/prisma/` — schema مرجع قدیمی، نباید با schema اصلی تداخل کند

---

## ۱۳. Logging و Monitoring (کم 🟢)

**کار لازم**:
- [ ] تنظیم log rotation برای Docker containers
- [ ] اضافه کردن `logging` driver به compose:
```yaml
logging:
  driver: json-file
  options:
    max-size: "10m"
    max-file: "3"
```
- [ ] اختیاری: اضافه کردن سرویس monitoring (مثلاً uptime-kuma) به stack

---

## ترتیب اجرا (پیشنهادی)

| مرحله | تسک‌ها | توضیح |
|--------|--------|-------|
| **۱** | ۲, ۳ | init دیتابیس و health endpoints — سریع و مستقل |
| **۲** | ۱ | جداسازی دیتابیس‌ها — بزرگ‌ترین تغییر ساختاری |
| **۳** | ۴, ۵ | env vars و نام‌گذاری — cleanup |
| **۴** | ۶ | reverse proxy — لازمه deploy واقعی |
| **۵** | ۹ | امنیت پورت‌ها — قبل از expose به اینترنت |
| **۶** | ۷, ۸, ۱۲ | بهینه‌سازی و پاک‌سازی |
| **۷** | ۱۰ | backup/restore |
| **۸** | ۱۱ | CI/CD با Gitea |
| **۹** | ۱۳ | monitoring |
