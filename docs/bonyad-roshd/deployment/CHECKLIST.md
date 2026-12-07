# چک‌لیست استقرار — بonyad-roshd

> بر اساس `docs/core/playbook/CHECKLIST.md` و `docs/core/docker/CI.md`.

## پیش از deploy

- [ ] `pnpm typecheck` سبز (۴۳/۴۳ baseline)
- [ ] `pnpm --filter @atlas/bonyad-roshd build` موفق
- [ ] `.env` ریشه تنظیم شده (`DATABASE_URL`, `NEXTAUTH_*`)
- [ ] `pnpm install` روی هاست (نه فقط در کانتینر)
- [ ] `prisma generate` روی هاست (در `node_modules/@prisma/bonyad-roshd-client`)
- [ ] compose dev/prod فایل‌ها اضافه شده
- [ ] پورت dev/prod ثبت شده (بدون تداخل با ۳۰۰۲–۳۰۲۱)

## Deploy

- [ ] `docker compose up -d` روی LXC services
- [ ] health route پاسخ می‌دهد (`/api/health`)
- [ ] لاگین تست شده
- [ ] migration اعمال شده (`prisma migrate deploy`)

## پس از deploy

- [ ] auto_deploy روی push به main (در صورت فعال‌سازی)
- [ ] بک‌آپ دیتابیس در deploy-kit ثبت شده
```
Call `write_file` with the required parameters.<|end|><|start|>Assistant to=bash<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="command">
echo ok