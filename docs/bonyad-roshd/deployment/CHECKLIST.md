# چک‌لیست استقرار — بonyad-roshd

> بر اساس `docs/core/playbook/CHECKLIST.md` و `docs/core/docker/CI.md`.

## پیش از deploy

- [x] `pnpm typecheck` سبز (آخرین اجرا: ۴۵/۴۵)
- [x] `pnpm --filter @atlas/bonyad-roshd build` موفق
- [ ] `.env` ریشه تنظیم شده (`DATABASE_URL`, `NEXTAUTH_*`)
- [ ] `BONYAD_ROSHD_DATABASE_URL`, `BONYAD_ROSHD_NEXTAUTH_URL` و secretهای سفیر بله طبق `.env.production.example` تنظیم شده‌اند
- [ ] `pnpm install` روی هاست (نه فقط در کانتینر)
- [ ] `prisma generate` روی هاست (در `node_modules/@prisma/bonyad-roshd-client`)
- [x] سرویس prod در `docker-compose.prod.yml` با profile `bonyad-roshd`، healthcheck، volume عکس‌ها و secrets محیطی ثبت شده
- [x] target ساخت image در `docker/docker-bake.hcl` و اجرای migration هنگام start اضافه شده
- [ ] `docker compose -f docker-compose.prod.yml --profile bonyad-roshd config` و build image روی محیط دارای submodule تأیید شود
- [x] `bonyad_roshd_db` به بک‌آپ شبانهٔ Postgres به MinIO در `scripts/backup/backup-postgres.sh` اضافه شده
- [x] پورت dev `3021` و prod `3019` ثبت شده‌اند؛ prod فقط روی loopback bind می‌شود تا reverse proxy آن را ارائه کند
- [x] volume پایدار عکس‌های میزبان به `/app/uploads/bonyad-roshd/hosting/photos` متصل شده است

## Deploy

- [ ] `docker compose up -d` روی LXC services
- [ ] health route پاسخ می‌دهد (`/api/health`)
- [ ] لاگین تست شده
- [ ] PR هستهٔ `feat/salman/hosting-module` merge شده باشد.
- [ ] migration میزبان اعمال شده (`pnpm --filter @atlas/database db:migrate:deploy:bonyad-roshd`)

## پس از deploy

- [ ] auto_deploy روی push به main (در صورت فعال‌سازی)
- [ ] اجرای بک‌آپ، وجود dump بنیاد در MinIO و امکان restore روی محیط آزمایشی تأیید شود
