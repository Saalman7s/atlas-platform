# استقرار رشدانه روی `services`

> ادغام و به‌روزرسانی چک‌لیست قبلی `docs/bonyad-roshd/deployment/CHECKLIST.md` با وضعیت فعلی
> اپ رشدانه روی `bonyad-roshd.ir` (۱۴۰۵/۰۹/۲۵).

## وضعیت فعلی تولید

| مورد | مقدار |
|---|---|
| اپ/سرویس | `apps/roshdaneh` |
| میزبان | LXC `services` (بنیاد رشد) |
| پوشهٔ compose | `/opt/atlas/bonyad-roshd` |
| کانتینر | `atlas-bonyad-roshd-prod` (سرویس compose `app`) |
| ایمیج | `registry.bonyad-roshd.ir/atlas/roshdaneh:latest` (build از CI) |
| پورت | میزبان `127.0.0.1:3019` → کانتینر `3000` |
| دامنه/Traefik | `bonyad-roshd.ir` با priority 200 |
| سلامت | `https://bonyad-roshd.ir/api/health` → `200 {"status":"ok","app":"roshdaneh"}` |
| ورود | `https://bonyad-roshd.ir/login` |
| دیتابیس | کانتینر `bonyad-roshd-postgres`، دیتابیس‌های `roshdaneh_db` و `bonyad_roshd_db` |
| رجیستری | `https://registry.bonyad-roshd.ir` |

## CI/CD

- workflow: `.gitea/workflows/ci.yml` (مخزن `bonyad-roshd/atlas-platform`).
- jobها: `quality` (typecheck/test) ← `build` (bake target `roshdaneh`، push به رجیستری) ←
  `deploy` (اجرای forced command `/usr/local/bin/bonyad-ci-deploy` روی services: `docker
  compose pull && docker compose up -d` در `/opt/atlas/bonyad-roshd`).
- برای ساخت/دیپلوی دستی: workflow_dispatch با `force_apps=roshdaneh` (یا
  `ops/deploy-now.sh` طبق `infrastructure.md`).
- build target در `docker/docker-bake.hcl`: هدف `roshdaneh` با
  `PRISMA_EXTRA_APPS="bonyad-roshd mizban"`.
- entrypoint کانتینر با `APP_NAME=roshdaneh` مایگریشن‌های `roshdaneh_db` را اجرا می‌کند؛
  مایگریشن‌های `bonyad_roshd_db` (schema `bonyad-roshd`) جداگانه و هم‌زمان با تغییر
  schema باید اجرا شوند.

## پیش از deploy

- [ ] تغییر schema فقط در `packages/core` (submodule) و migration آن در PR هسته merge شده باشد.
- [ ] `pnpm typecheck` و تست‌های مربوط سبز باشند؛ build اپ (`@atlas/roshdaneh`) موفق باشد.
- [ ] migrationها روی کپی/دیتابیس آزمایشی rehearsal شده باشند (نه فقط روی production).
- [ ] `.env` در `/opt/atlas/bonyad-roshd` مقدارهای لازم را دارد: `POSTGRES_*`،
  `BONYAD_ROSHD_IMAGE`، `BONYAD_ROSHD_NEXTAUTH_URL`، `NEXTAUTH_SECRET`،
  `ROSHDANEH_DATABASE_URL`/`BONYAD_ROSHD_DATABASE_URL` (داخل compose از `POSTGRES_*` ساخته
  می‌شوند)، کلیدهای بله، `ZIBAL_MERCHANT_ID`، `VAPID_*`، `CRON_SECRET`، و متغیرهای object storage:
  `S3_ENDPOINT`، `S3_PORT`، `S3_USE_SSL`، `S3_REGION`، `S3_ACCESS_KEY`، `S3_SECRET_KEY`،
  `ROSHDANEH_S3_BUCKET` (bucket خصوصی از پیش ساخته‌شده و در backup). بدون این‌ها آپلود/خواندن
  فایل با 503 پاسخ می‌دهد. پس از deploy، اسکریپت `apps/roshdaneh/scripts/migrate-files-to-storage.mjs`
  را ابتدا dry-run و سپس در صورت وجود دادهٔ قدیمی با `--apply` اجرا کنید؛ جزئیات در
  `FILE_STORAGE_PLAN.md`.
- [ ] از `.env` و `docker-compose.yml` روی services نسخهٔ پشتیبان گرفته شده باشد.
- [ ] `docker-compose.yml` سرویس `app` با `APP_NAME: roshdaneh` و ایمیج
  `registry.bonyad-roshd.ir/atlas/roshdaneh:latest` باشد.
- [ ] target `bonyad-roshd` در bake/composeهای قدیمی حذف شده (اپ قدیمی دیگر وجود ندارد).

## Deploy

- [ ] PR به `main` merge شود یا workflow_dispatch با `force_apps=roshdaneh` اجرا شود.
- [ ] jobهای `quality`، `build` و `deploy` سبز باشند.
- [ ] کانتینر `atlas-bonyad-roshd-prod` در وضعیت `running/healthy` باشد.
- [ ] `/api/health` مقدار `app: roshdaneh` و کد ۲۰۰ بدهد.
- [ ] `/login` و یک صفحهٔ داشبورد باز شوند.
- [ ] لاگ‌های کانتینر بدون خطای تکرارشونده باشند (worker پوش، cronها و reconcile).

## پس از deploy

- [ ] migrationهای هر دو دیتابیس اعمال/تأیید شده باشند (`_prisma_migrations`).
- [ ] backup شبانه شامل `roshdaneh_db` و `bonyad_roshd_db` باشد؛ dump و امکان restore
  روی محیط آزمایشی تأیید شود.
- [ ] در صورت تغییر درگاه/پوش/OTP، یک آزمون واقعی کوتاه انجام شود.
- [ ] rollback مشخص باشد: برگشت ایمیج قبلی با tag/backup کانتینر و برگشت migration فقط
  در صورت سازگاری افزایشی.

## پاک‌سازی انجام‌شده

- اپ `apps/bonyad-roshd` حذف شد؛ کد آن در `apps/roshdaneh/bonyad` است.
- سرویس‌های `bonyad-roshd` از `docker-compose.dev.yml` و `docker-compose.prod.yml`،
  target `bonyad-roshd` از `docker/docker-bake.hcl` و اسکریپت `dev:bonyad-roshd` از
  `package.json` حذف شدند.
- مستندات `docs/bonyad-roshd` به `docs/roshdaneh` منتقل و این پوشه حذف شد.
