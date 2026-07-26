# Aatilis Panel — Deployment Checklist

## Dev

- [ ] `.env.development` یا env root شامل `AATILIS_DATABASE_URL` باشد.
- [ ] Prisma client ساخته شده باشد:

```bash
pnpm --filter @atlas/database db:generate:aatilis
```

- [ ] دیتابیس dev آماده باشد:

```bash
pnpm --filter @atlas/database db:push:aatilis
pnpm --filter @atlas/database db:seed:aatilis
```

- [ ] dev server بالا بیاید:

```bash
pnpm dev:aatilis
```

- [ ] Docker dev در صورت نیاز:

```bash
docker compose -f docker-compose.dev.yml up -d aatilis-panel
```

## Production Compose

سرویس production در `docker-compose.prod.yml` تعریف شده است:

- profile: `aatilis-panel`
- image: `registry.aatilis.ir/atlas/aatilis-panel:${IMAGE_TAG:-latest}`
- container: `atlas-aatilis-panel-prod`
- bind: `127.0.0.1:3016:3000`
- healthcheck: `/api/health`

راه‌اندازی:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production --profile aatilis-panel up -d
```

Healthcheck دستی:

```bash
curl -f http://127.0.0.1:3016/api/health
```

## Env Required

حداقل production:

- [ ] `AATILIS_DATABASE_URL`
- [ ] `AATILIS_NEXTAUTH_URL`
- [ ] `NEXTAUTH_SECRET` با طول حداقل ۳۲ کاراکتر
- [ ] `MINIO_ROOT_USER`
- [ ] `MINIO_ROOT_PASSWORD`
- [ ] `AATILIS_MINIO_BUCKET`

Integrationها:

- [ ] `AAPANEL_URL`
- [ ] `AAPANEL_API_KEY`
- [ ] `AAPANEL_WWWROOT`
- [ ] `IRANSERVER_API_KEY`
- [ ] `IRANSERVER_API_URL`
- [ ] `ZIBAL_MERCHANT_ID`
- [ ] `ZIBAL_API_URL`
- [ ] `SMS_IR_API_KEY`
- [ ] `SMS_IR_LINE_NUMBER`
- [ ] `WOO_WEBHOOK_SECRET`
- [ ] `SMTP_HOST`
- [ ] `SMTP_PORT`
- [ ] `SMTP_USER`
- [ ] `SMTP_PASS`
- [ ] `SMTP_FROM`

برای site provisioning (AAT-03)، backup/restore (AAT-04)، و file manager روی سرور واقعی — این‌ها دیگر optional نیستند اگر این فیچرها لازم‌اند:

- [ ] `SSH_HOST` — به هاست aaPanel واقعی
- [ ] `SSH_PORT` (پیش‌فرض 22)
- [ ] `SSH_USER` — باید یا `root` باشد یا سطح دسترسی معادلش را داشته باشد؛ site provisioning با `sudo btpython ...` روی مسیر `/www/server/panel/data/agent/skills/wordpress_deploy/script/wp_helper.py` اجرا می‌شود (این دایرکتوری فقط برای root خواندنی است) و restore هم برای overwrite فایل‌های سایت به مالکیت یکسان با کاربر SSH نیاز دارد
- [ ] `SSH_PRIVATE_KEY` — محتوای کلید (نه مسیر فایل)؛ می‌تواند با `\n` literal escape شده در یک خط env باشد
- [ ] bucket واقعی MinIO/S3 که `MINIO_BUCKET`/`AATILIS_MINIO_BUCKET` بهش اشاره می‌کند از قبل ساخته شده باشد (backup service خودش bucket نمی‌سازد)

Optional:

- [ ] `AATILIS_MAIN_SITE_URL`
- [ ] `AATILIS_STORAGE_CDN_URL`
- [ ] `PHPMYADMIN_URL`
- [ ] `ARCAPTCHA_SITE_KEY`
- [ ] `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`
- [ ] `RECAPTCHA_SECRET_KEY`

## Database Migration

Entry point production برای `APP_NAME=aatilis-panel` این کار را انجام می‌دهد:

```bash
prisma migrate deploy --config=./prisma.config.aatilis.ts
```

قبل از first deploy:

- [ ] اگر دیتابیس empty است، migrate deploy کافی است.
- [ ] اگر schema از قبل وجود دارد ولی `_prisma_migrations` ندارد، migrationها باید baseline شوند.
- [ ] schema canonical و app-local copy sync باشند.

## Smoke Test

- [ ] `/api/health` پاسخ 200 بدهد.
- [ ] `/signin` لود شود.
- [ ] login با admin seed یا user production انجام شود.
- [ ] redirect به dashboard درست باشد.
- [ ] `/dashboard/sites` بدون خطای runtime باز شود.
- [ ] `/dashboard/domains` بدون خطای runtime باز شود.
- [ ] `/file-manager` با serverId واقعی حداقل list را انجام دهد.
- [ ] `/dashboard/sms` templateها را بگیرد و ارسال با env واقعی تست شود.
- [ ] Zibal request با callback production تست شود.
- [ ] WooCommerce webhook با secret واقعی و payload تستی verify شود.

## Known Gaps Before Public Production

- [x] account/demo routeها از منوی محصول جدا شدند (routeهای فیزیکی هنوز در filesystem هستند، فقط لینک ندارند).
- [x] site provisioning واقعی پیاده‌سازی و تا مرز نصب WordPress تست شد (`lib/site-provision.ts`) — روی یک سرور aaPanel production سالم باید نهایی تست شود.
- [x] backup/restore واقعی پیاده‌سازی و با نوع FILES end-to-end تست شد (`services/backup-service.ts`) — نوع DATABASE/FULL روی سرور production باید تست شود.
- [x] file manager با سرور SSH واقعی تست شد (list/mkdir/delete) — upload/rename/copy/move/chmod/compress/extract/search هنوز تست نشده.
- [x] admin-only menu visibility اعمال شد.
- [ ] تاریخ‌های باقی‌مانده به `@atlas/persian-date` منتقل شوند (`components/sites/site-card.tsx`, `dashboard/sites/[id]/page.tsx`).
- [ ] تاریخچه‌ی پرداخت در billing و فیچرهای اعلان‌ها/کلیدهای API (نیاز به schema/API جدید).
- [ ] در production، `SSH_USER` باید root یا معادلش باشد (بالا را ببینید) وگرنه site provisioning و restore با خطای permission مواجه می‌شوند.
