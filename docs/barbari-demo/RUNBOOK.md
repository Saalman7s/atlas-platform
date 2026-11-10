# راهنمای اجرای دمو بارنامه (باربری)

مسیر اجرا را می‌گوید؛ تصمیم و شواهد در `docs/barbari-demo/tasks/demo-1/DECISIONS.md` §ت۱۱.

## ۱. بالا آوردن پشته

`db`، `redis`، `minio` همیشه‌روشن‌اند — خاموش یا ری‌استارت نشوند. فقط سرویس `barname`:

```bash
cd /home/saeed/projects/atlas-platform
docker compose -f docker-compose.dev.yml up -d barname
```

## ۲. Migration و Seed — از میزبان، نه داخل کانتینر

کانتینر `atlas-barname-dev` هیچ mount ی `demos` ندارد و لازم هم ندارد؛ seed از میزبان با
URL ی `localhost` اجرا می‌شود (سرویس `db` پورت ۵۴۳۲ را روی میزبان منتشر می‌کند):

```bash
BARNAME_DATABASE_URL=postgresql://atlas:atlas@localhost:5432/barname_db \
  pnpm --filter @atlas/database db:migrate:deploy:barname

BARNAME_DATABASE_URL=postgresql://atlas:atlas@localhost:5432/barname_db \
  pnpm --filter @atlas/database db:seed:demo:barname
```

اجرای دوم همان شمارش‌ها را چاپ می‌کند (idempotent). بدون `BARNAME_DATABASE_URL` اسکریپت
پیام راهنما می‌چاپد و با exit غیرصفر تمام می‌شود، نه stack trace.

**داخل کانتینر `pnpm` نزنید** — کانتینرهای dev فقط باینری مستقیم می‌پذیرند
(`docs/core/DATABASE_MIGRATIONS.md`).

## ۳. ورود

آدرس: `http://localhost:3017`

لاگین‌های fixture در `demos/barbari/data/users.json` هستند (رمز مشترک = `devPassword` همان
فایل)؛ از آن‌جا بخوانید، این‌جا کپی نشده‌اند.
