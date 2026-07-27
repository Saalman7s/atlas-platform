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

- [x] `SSH_HOST` — ست شد در `.env.production` (`193.151.145.132`، همان سرور aaPanel واقعی)
- [x] `SSH_PORT` — `2488`
- [x] `SSH_USER=root` — یک کلید ed25519 اختصاصی (`aatilis-panel-prod`) additive به `root/.ssh/authorized_keys` روی سرور اضافه شد (کلیدهای قبلی `root@aatilis01`/`aatilis-app` دست‌نخورده ماندند)؛ لاگین root با کلید جدید تست و تایید شد
- [x] `SSH_PRIVATE_KEY` — محتوای کلید با `\n` literal escape در `.env.production` ست شد؛ round-trip (`resolvePrivateKey` در `lib/ssh-client.ts`) با اسکریپت تست تایید شد که دقیقاً به کلید اصلی برمی‌گردد
- [x] bucket واقعی MinIO — `aatilis-assets` روی `atlas-minio-prod` (MinIO مشترک production) با `mc mb` ساخته شد و در `AATILIS_MINIO_BUCKET` ست شد
- [x] `AATILIS_DATABASE_URL` — دیتابیس `aatilis_db` روی `atlas-postgres-prod` ساخته شد (owner: atlas)
- [x] `AATILIS_NEXTAUTH_URL=https://panel.aatilis.ir` — vhost از قبل با SSL واقعی وجود داشت؛ **باگ واقعی پیدا و رفع شد**: پروکسی nginx به پورت اشتباه (`3001`) اشاره داشت، به `3016` (پورت واقعی prod compose) اصلاح و nginx reload شد
- [x] `AAPANEL_URL`/`AAPANEL_API_KEY`/`AAPANEL_WWWROOT` — کلید API قدیمی aaPanel قابل بازیابی نبود (فقط md5 آن ذخیره شده بود)؛ یک کلید تازه صادر و در `api.json` جایگزین شد، با فراخوانی واقعی API تست و تایید شد
- [x] deploy واقعی end-to-end انجام شد: image تازه build+push شد (registry stale بود، migration `add_site_failed_status` و همه‌ی fixهای session قبل را نداشت)، `docker compose --profile aatilis-panel up -d` روی سرور اجرا شد، هر ۳ migration اعمال شد، healthcheck و `/signin` (HTTP 200) روی `https://panel.aatilis.ir` تایید شد
- [x] admin seed شد (`admin@aatilis.ir` با پسورد تصادفی تازه، نه پسورد ثابت داخل `seed.ts` که در git است) — پسورد فقط در چت گزارش شد، جایی commit نشد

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
