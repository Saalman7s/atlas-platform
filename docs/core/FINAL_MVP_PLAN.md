# پلن نهایی آماده‌سازی Atlas Platform برای Deploy روی سرور

> این فایل نتیجه بررسی کامل پروژه است و کارهایی که باید توسط agent های اجرایی انجام شود را لیست می‌کند.
> هدف: پلتفرم آماده deploy روی سرور production باشد.
> **اولویت**: بالا → پایین

---

## ۱. تنظیم دامنه‌های واقعی در Caddyfile (بحرانی 🔴)

**مشکل**: `docker/caddy/Caddyfile` و `docker-compose.prod.yml` از `yourdomain.com` placeholder استفاده می‌کنند. باید با دامنه واقعی جایگزین شوند.

**کار لازم**:
- [ ] در `docker/caddy/Caddyfile` تمام `yourdomain.com` را با دامنه واقعی جایگزین کنید
- [ ] `admin@yourdomain.com` را با ایمیل واقعی برای Let's Encrypt جایگزین کنید
- [ ] در `.env.production` متغیرهای دامنه را تنظیم کنید

---

## ۲. ساخت فایل `.env.production` واقعی روی سرور (بحرانی 🔴)

**مشکل**: فایل `.env.production.example` موجود است اما فایل واقعی `.env.production` باید روی سرور ساخته شود.

**کار لازم**:
- [ ] روی سرور: `cp .env.production.example .env.production`
- [ ] مقادیر زیر را با مقادیر واقعی پر کنید:
  - `POSTGRES_PASSWORD` — رمز قوی PostgreSQL
  - `ETEBAR_DATABASE_URL` — با رمز واقعی
  - `PAYROLL_DATABASE_URL` — با رمز واقعی
  - `NEXTAUTH_SECRET` — با `openssl rand -hex 32`
  - `REDIS_PASSWORD` — رمز قوی Redis
  - `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` — credentials واقعی
  - `OPENAI_API_KEY` / `GEMINI_API_KEY` / `GAPGPT_API_KEY` — کلیدهای AI
  - `WEBHOOK_SECRET` — برای امضای webhook وردپرس
  - `NEXTAUTH_URL` برای هر app با دامنه واقعی

---

## ۳. اجرای اولیه و migration روی سرور (بحرانی 🔴)

**مشکل**: دیتابیس‌ها باید init و migrate شوند قبل از اولین اجرا.

**کار لازم**:
- [ ] `docker compose --env-file .env.production -f docker-compose.prod.yml up -d db redis`
- [ ] صبر کنید تا PostgreSQL آماده شود (init-databases.sh اجرا می‌شود و etebar_db, payroll_db, aip_db ساخته می‌شوند)
- [ ] اجرای migration etebar:
  ```bash
  docker compose --env-file .env.production -f docker-compose.prod.yml run --rm etebar \
    node_modules/.bin/prisma migrate deploy --schema=./prisma/etebar/schema.prisma
  ```
- [ ] اجرای migration payroll:
  ```bash
  docker compose --env-file .env.production -f docker-compose.prod.yml run --rm payroll \
    node_modules/.bin/prisma migrate deploy --schema=./prisma/payroll/schema.prisma
  ```
- [ ] migration ai-print-api به‌صورت خودکار در entrypoint اجرا می‌شود

---

## ۴. build و deploy کامل (بحرانی 🔴)

**کار لازم**:
- [ ] `docker compose --env-file .env.production -f docker-compose.prod.yml build`
- [ ] `docker compose --env-file .env.production -f docker-compose.prod.yml up -d`
- [ ] بررسی وضعیت: `docker compose -f docker-compose.prod.yml ps`
- [ ] بررسی لاگ‌ها: `docker compose -f docker-compose.prod.yml logs -f`

---

## ۵. تنظیم Prisma schema path در prod entrypoint (بالا 🟠)

**مشکل**: `docker/prod/entrypoint.sh` از مسیر `./prisma/etebar/schema.prisma` استفاده می‌کند اما در Dockerfile prod، schema ها باید از `packages/core/database/prisma/` کپی شوند.

**کار لازم**:
- [ ] بررسی کنید `Dockerfile.prod` (یا multi-stage Dockerfile) برای etebar/payroll، schema و migrations را به مسیر درست کپی می‌کند
- [ ] مسیر schema در `docker/prod/entrypoint.sh` با مسیر واقعی در image هماهنگ باشد
- [ ] اگر Dockerfile prod برای Next.js apps وجود ندارد، باید ساخته شود

---

## ۶. بررسی و ساخت Dockerfile production برای Next.js apps (بالا 🟠)

**مشکل**: Dockerfile production برای `apps/etebar` و `apps/payroll` مشخص نیست. در `docker-compose.prod.yml` از `build:` استفاده می‌شود اما Dockerfile مجزا برای prod وجود ندارد.

**کار لازم**:
- [ ] بررسی کنید آیا `apps/etebar/Dockerfile` و `apps/payroll/Dockerfile` وجود دارند
- [ ] اگر نه، یک Dockerfile multi-stage مشترک برای Next.js apps بسازید:
  - Stage 1: install deps با pnpm
  - Stage 2: build (prisma generate + next build)
  - Stage 3: runner (فقط `.next/standalone`, `public`, `prisma/`)
- [ ] `next.config.ts` باید `output: 'standalone'` داشته باشد

---

## ۷. تنظیم seed اولیه برای etebar و payroll (متوسط 🟡)

**مشکل**: بدون seed، هیچ user ادمینی در دیتابیس وجود ندارد و login ممکن نیست.

**کار لازم**:
- [ ] بررسی کنید `packages/core/database/prisma/etebar/seed.ts` وجود دارد و user ادمین می‌سازد
- [ ] بررسی کنید `packages/core/database/prisma/payroll/seed.ts` وجود دارد
- [ ] اجرای seed پس از migration:
  ```bash
  docker compose run --rm etebar tsx packages/core/database/prisma/etebar/seed.ts
  ```

---

## ۸. تنظیم Gitea و CI/CD (متوسط 🟡)

**مشکل**: workflow در `.gitea/workflows/deploy.yml` آماده است اما Gitea باید روی سرور تنظیم شود.

**کار لازم**:
- [ ] راهنمای کامل در `docs/core/GITEA_SETUP.md` موجود است — آن را دنبال کنید
- [ ] SSH key برای deploy runner تنظیم شود
- [ ] Secret های Gitea Actions تنظیم شوند: `SSH_HOST`, `SSH_USER`, `SSH_KEY`, `SSH_PORT`
- [ ] اولین deploy دستی انجام شود، سپس CI/CD فعال شود

---

## ۹. تنظیم cron backup (متوسط 🟡)

**کار لازم**:
- [ ] روی سرور: `chmod +x scripts/setup-cron.sh && ./scripts/setup-cron.sh`
- [ ] بررسی کنید backup directory وجود دارد: `mkdir -p /var/backups/atlas`
- [ ] اولین backup دستی: `./scripts/backup-all.sh`

---

## ۱۰. تنظیم WordPress Plugin (متوسط 🟡)

**کار لازم**:
- [ ] Plugin را از `plugins/ai-print-wp/` در WordPress نصب کنید
- [ ] در تنظیمات plugin:
  - API URL: `http://ai-print-api:4010` (داخل Docker) یا دامنه واقعی
  - API Token: همان `dev-token-default` یا token جدید از دیتابیس
  - Webhook Secret: همان مقدار `WEBHOOK_SECRET` در `.env.production`

---

## ۱۱. MinIO bucket اولیه (کم 🟢)

**کار لازم**:
- [ ] پس از اجرای stack، وارد MinIO Console شوید
- [ ] bucket `aip-assets` را بسازید (اگر خودکار ساخته نشد)
- [ ] policy bucket را روی `private` بگذارید

---

## ۱۲. smoke test نهایی (کم 🟢)

**کار لازم**:
- [ ] `bash services/ai-print-api/scripts/smoke-e2e.sh`
- [ ] بررسی health endpoints:
  - `https://etebar.yourdomain.com/api/health`
  - `https://payroll.yourdomain.com/api/health`
  - `https://ai-print.yourdomain.com/api/health`
  - `https://api.ai-print.yourdomain.com/api/v1/health/live`

---

## ترتیب اجرا (پیشنهادی)

| مرحله | تسک | توضیح |
|--------|-----|-------|
| **۱** | ۱, ۲ | تنظیم دامنه و env — پیش‌نیاز همه چیز |
| **۲** | ۶ | Dockerfile prod برای Next.js apps |
| **۳** | ۵ | هماهنگی entrypoint با schema path |
| **۴** | ۳, ۴ | اجرای اولیه، migration، deploy |
| **۵** | ۷ | seed دیتابیس‌ها |
| **۶** | ۱۰, ۱۱ | WordPress plugin و MinIO bucket |
| **۷** | ۹ | cron backup |
| **۸** | ۸ | Gitea CI/CD |
| **۹** | ۱۲ | smoke test نهایی |

---

## نکات مهم که قبلاً انجام شده

- [x] جداسازی دیتابیس‌ها (etebar_db, payroll_db, aip_db)
- [x] اسکریپت init PostgreSQL (`docker/postgres/init-databases.sh`)
- [x] Health endpoints برای همه Next.js apps
- [x] Caddy reverse proxy با SSL در `docker-compose.prod.yml`
- [x] بستن پورت‌های داخلی در production
- [x] Redis با password
- [x] Log rotation برای همه سرویس‌ها
- [x] Backup/restore scripts (`scripts/backup-all.sh`, `scripts/restore.sh`)
- [x] Gitea Actions workflow (`.gitea/workflows/deploy.yml`)
- [x] Migrations etebar و payroll در مسیر صحیح
- [x] Migration های ai-print-api از پروژه قدیم منتقل شدند
- [x] `.gitignore` اصلاح شد تا migrations track شوند
