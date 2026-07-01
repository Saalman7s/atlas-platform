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

---

## ⚠️ نکات حیاتی کشف‌شده در اجرای واقعی (اضافه‌شده بعد از تست dev)

### 6.6 رفع مشکل CSS/Tailwind — Dashboard (`apps/ai-print`)

**مشکل**: صفحات Dashboard کاملاً بدون استایل بودند — فقط فونت Vazirmatn لود می‌شد.

**دلیل**: فایل `apps/ai-print/postcss.config.mjs` وجود نداشت. بدون آن، Tailwind v4 CSS را پردازش نمی‌کند — `@source`، `@custom-variant` و همه utility class‌ها نادیده گرفته می‌شوند.

**fix اعمال‌شده** (commit `04889e9`):
- `apps/ai-print/postcss.config.mjs` ساخته شد (مثل etebar)
- `@source` paths صحیح در `globals.css` (vendor metronic + packages/core/ui + components)
- کپی لوکال فایل‌های CSS مترونیک در `apps/ai-print/styles/`
- `tw-animate-css`, `@tailwindcss/postcss`, `postcss` به `package.json` اضافه شد

**تأثیر production**: این fix در source کامیت شده — build خودکار production درست کار می‌کند.

---

### 6.7 تنظیم Webhook URL برای پلاگین WordPress

**مشکل**: `webhookUrl` در جدول `Tenant` در DB ذخیره می‌شود ولی توسط env var seed نمی‌شود. اگر این فیلد `null` باشد، API هیچ webhook‌ای نمی‌فرستد.

**راه‌حل**: بعد از اولین deploy، این query را در `aip_db` اجرا کن:

```sql
UPDATE "Tenant"
SET "webhookUrl" = 'https://YOUR-WORDPRESS-DOMAIN/?rest_route=/aipp/v1/webhook'
WHERE slug = 'default';
```

یا با psql داخل container:

```bash
docker exec -it atlas-db-prod psql -U atlas -d aip_db -c \
  "UPDATE \"Tenant\" SET \"webhookUrl\"='https://YOUR-WP-DOMAIN/?rest_route=/aipp/v1/webhook' WHERE slug='default';"
```

**⚠️ فرمت URL webhook در WordPress**:
- اگر **Pretty Permalinks فعال باشد** (Settings → Permalinks → Post name): `/wp-json/aipp/v1/webhook`
- اگر **Pretty Permalinks غیرفعال باشد** (پیش‌فرض): `/?rest_route=/aipp/v1/webhook`
- **توصیه production**: Pretty Permalinks را فعال کن (ضروری برای WooCommerce) و از `/wp-json/aipp/v1/webhook` استفاده کن.

**تأیید شده در تست**: هر دو فرمت URL کار می‌کنند، هر دو فرمت امضا (`<hex>` و `sha256=<hex>`) verify می‌شوند، و امضای نادرست با 401 رد می‌شود.

---

### 6.8 Checklist کامل Production Deploy

ترتیب صحیح اجرا:

```bash
# ۱. build images
docker compose -f docker-compose.prod.yml --env-file .env.production build

# ۲. اجرای services (DB اول بالا می‌آید)
docker compose -f docker-compose.prod.yml --env-file .env.production up -d db redis minio

# ۳. منتظر healthcheck DB
docker compose -f docker-compose.prod.yml ps

# ۴. بالا آوردن API (migration خودکار اجرا می‌شود)
docker compose -f docker-compose.prod.yml --env-file .env.production up -d ai-print-api

# ۵. تنظیم webhookUrl tenant (فقط دفعه اول)
docker exec atlas-db-prod psql -U atlas -d aip_db -c \
  "UPDATE \"Tenant\" SET \"webhookUrl\"='https://YOUR-WP-DOMAIN/wp-json/aipp/v1/webhook' WHERE slug='default';"

# ۶. بالا آوردن بقیه سرویس‌ها
docker compose -f docker-compose.prod.yml --env-file .env.production up -d

# ۷. smoke test
API_BASE=https://api.YOUR-DOMAIN TOKEN=YOUR-PROD-TOKEN \
  bash services/ai-print-api/scripts/smoke-e2e.sh

# ۸. تأیید webhook
# در WordPress admin → Settings → AI Print Platform → Test Connection
# وضعیت باید "Connected" باشد
```

---

### 6.9 متغیرهای `.env.production` که حتماً باید ست شوند

علاوه بر موارد موجود در مستندات قبلی، این موارد را حتماً ست کن:

```bash
# Tenant پیش‌فرض
DEFAULT_TENANT_API_TOKEN=<یک token تصادفی قوی>
DEFAULT_TENANT_WEBHOOK_SECRET=<همان مقداری که در plugin تنظیم می‌کنی>

# MinIO — bucket باید قبلاً ساخته شود
MINIO_BUCKET=aip-assets

# WordPress plugin (در خود WP settings وارد می‌شود، نه env)
# AIPP Plugin → Settings → API URL: http://ai-print-api:4010
# AIPP Plugin → Settings → API Token: همان DEFAULT_TENANT_API_TOKEN
# AIPP Plugin → Settings → Webhook Secret: همان DEFAULT_TENANT_WEBHOOK_SECRET
```

---

### 6.10 E2E تأیید‌شده در تست واقعی (۱ تیر ۱۴۰۴)

جریان کامل تأیید شد:

| مرحله | Endpoint | نتیجه |
|-------|----------|--------|
| Connection | `GET /api/v1/health/live` از WP container | ✅ |
| Auth | `GET /api/v1/auth/test` با token | ✅ |
| Upload | `POST /api/v1/orders/upload` با PNG | ✅ |
| Order | `POST /api/v1/orders` با JSON body | ✅ |
| Processing | Worker → AI → MinIO | ✅ `PREVIEW_READY` < 1s |
| Release | `POST /api/v1/orders/:id/release` | ✅ `PRINT_READY` + TIFF URL |
| Webhook | `POST /?rest_route=/aipp/v1/webhook` | ✅ ذخیره در WP DB |
| Signature `sha256=` | هر دو فرمت امضا | ✅ |
| Invalid signature | رد امضای اشتباه | ✅ 401 |
