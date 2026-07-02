# Mizban — راهنمای استقرار on-prem (PC ویندوزی)

> این سند F0-5 را پوشش می‌دهد: راه‌اندازی مستقل Mizban با Docker روی یک PC (ویندوز یا لینوکس) در شبکه‌ی محلی مشتری، بدون وابستگی به اینترنت یا زیرساخت SaaS شرکت.
> فایل‌های مرتبط: [`docker-compose.mizban.yml`](../../docker-compose.mizban.yml) · [`.env.mizban.example`](../../.env.mizban.example) · [`scripts/mizban-backup.sh`](../../scripts/mizban-backup.sh) · [`scripts/mizban-restore.sh`](../../scripts/mizban-restore.sh)

---

## ۱) پیش‌نیازها

- **Docker Desktop** روی ویندوز (با WSL2 backend) نصب و در حال اجرا باشد.
- کلون یا کپی مونوریپو `atlas-platform` روی سیستم (نیازی به کل تاریخچه‌ی git نیست؛ یک checkout ساده کافی است).
- دسترسی به رجیستری npm داخلی برای build (طبق `ARG NPM_REGISTRY` در `docker/prod/Dockerfile`) — اگر آفلاین کامل نیاز است، ایمیج را از قبل در محیطی با اینترنت build و از طریق `docker save`/`docker load` منتقل کنید.

## ۲) تنظیم Environment

```powershell
copy .env.mizban.example .env.mizban
notepad .env.mizban
```

مقادیر زیر را حتماً عوض کنید:
- `POSTGRES_PASSWORD` — رمز قوی و یکتا
- `NEXTAUTH_SECRET` — با `openssl rand -hex 32` یا مشابه آن بسازید
- `NEXTAUTH_URL` — آدرس IP سیستم روی LAN، مثلاً `http://192.168.1.50:3015` (با `ipconfig` پیدا کنید)

## ۳) Build و اجرا

```powershell
docker compose -f docker-compose.mizban.yml --env-file .env.mizban up -d --build
```

این دستور سه سرویس را بالا می‌آورد:
| سرویس | نقش |
|-------|-----|
| `mizban-app` | اپ Next.js standalone، پورت `${MIZBAN_PORT:-3015}` |
| `mizban-postgres` | دیتابیس اختصاصی (`postgres:18-alpine`)، داده در volume `mizban_postgres_data` |
| `mizban-backup` | بکاپ روزانه‌ی `pg_dump` به `./backups/mizban` |

migration‌ها به‌صورت خودکار در `entrypoint.sh` هنگام استارت اپ اجرا می‌شوند (`prisma migrate deploy`).

## ۴) دسترسی

از هر دستگاه روی همان LAN/Wi-Fi:
```
http://<IP-سیستم>:3015
```

## ۵) Seed اولیه (کاربر SUPERADMIN + Tenant نمونه)

فقط یک‌بار، بعد از اولین بالا آمدن:
```powershell
docker exec -it mizban-app sh
# داخل کانتینر:
cd /app/prisma/mizban
node_modules/.bin/tsx seed.ts   # اگر tsx در ایمیج runtime نبود، seed را از یک ماشین dev با MIZBAN_DATABASE_URL اشاره‌شده به همین DB اجرا کنید
```
یا ساده‌تر: از یک محیط توسعه با دسترسی شبکه به همین Postgres (`MIZBAN_DATABASE_URL=postgresql://atlas:<pass>@<IP-سیستم>:5432/mizban_db` — نیازمند expose موقت پورت 5432)، دستور `pnpm --filter @atlas/database db:seed:mizban` را اجرا کنید.

## ۶) بکاپ و بازیابی

بکاپ به‌صورت خودکار هر ۲۴ ساعت در سرویس `backup` اجرا می‌شود (نگه‌داری آخرین `MIZBAN_BACKUP_KEEP` نسخه، پیش‌فرض ۱۴). فایل‌ها در `./backups/mizban/mizban_db_<timestamp>.sql.gz` ذخیره می‌شوند.

بکاپ دستی فوری:
```powershell
docker exec mizban-backup /scripts/mizban-backup.sh
```

بازیابی از یک فایل بکاپ (⚠️ دیتابیس را drop/recreate می‌کند):
```powershell
sh scripts/mizban-restore.sh ./backups/mizban/mizban_db_20260701_030000.sql.gz
```
(روی ویندوز این اسکریپت را از طریق Git Bash یا WSL اجرا کنید.)

جایگزین: **Windows Task Scheduler** می‌تواند به‌جای سرویس `backup` داخل compose، یک تسک روزانه با دستور زیر تعریف کند:
```powershell
docker exec mizban-postgres pg_dump -U atlas -d mizban_db | gzip > backups\mizban_db_%date%.sql.gz
```

## ۷) بروزرسانی نسخه

```powershell
git pull
docker compose -f docker-compose.mizban.yml --env-file .env.mizban up -d --build
```
(migration‌های جدید به‌صورت خودکار در استارت بعدی اپ اجرا می‌شوند.)

## ۸) توقف / خاموش کردن

```powershell
docker compose -f docker-compose.mizban.yml stop
```
(داده‌ها در volume باقی می‌مانند؛ `down -v` داده را پاک می‌کند — احتیاط کنید.)
