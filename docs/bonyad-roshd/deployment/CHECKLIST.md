# چک‌لیست استقرار — بonyad-roshd

> بر اساس `docs/core/playbook/CHECKLIST.md` و `docs/core/docker/CI.md`.

## پیش از deploy

- [x] `pnpm typecheck` سبز (آخرین اجرا: ۴۵/۴۵)
- [x] `pnpm --filter @atlas/bonyad-roshd build` موفق
- [ ] `.env` ریشه تنظیم شده (`DATABASE_URL`, `NEXTAUTH_*`)
- [ ] `pnpm install` روی هاست (نه فقط در کانتینر)
- [ ] `prisma generate` روی هاست (در `node_modules/@prisma/bonyad-roshd-client`)
- [ ] compose dev/prod فایل‌ها اضافه شده
- [ ] پورت dev/prod ثبت شده (بدون تداخل با ۳۰۰۲–۳۰۲۱)
- [ ] volume پایدار عکس‌های میزبان به `/app/uploads/bonyad-roshd/hosting/photos` متصل شود؛ در صورت استفاده از مسیر دیگر `BONYAD_HOSTING_UPLOAD_DIR` تنظیم شود.

## Deploy

- [ ] `docker compose up -d` روی LXC services
- [ ] health route پاسخ می‌دهد (`/api/health`)
- [ ] لاگین تست شده
- [ ] PR هستهٔ `feat/salman/hosting-module` merge شده باشد.
- [ ] migration میزبان اعمال شده (`pnpm --filter @atlas/database db:migrate:deploy:bonyad-roshd`)

## پس از deploy

- [ ] auto_deploy روی push به main (در صورت فعال‌سازی)
- [ ] بک‌آپ دیتابیس در deploy-kit ثبت شده
