# Onboarding Uzify — Deployment Checklist

> این چک‌لیست هنوز اجرا نشده — همراه با [`../tasks/TASKS.md`](../tasks/TASKS.md) پیش برو.

## دامنه‌ها

- [ ] `uzify.ir` — به‌عنوان site واقعی در aaPanel از قبل ثبت شده (id=87)؛ SSL و reverse proxy هنوز نه
- [ ] `panel.uzify.ir` — باید از صفر در aaPanel ثبت بشه (زیردامنه یا site جدا، طبق UZ-01)
- [ ] هر دو باید از طریق **site management خود aaPanel** ثبت بشن (نه فایل conf دستی) — درس گرفته‌شده از حذف خودکار `panel.aatilis.ir`

## Env (aatilis-panel — فقط تغییرات لازم)

- [ ] `AATILIS_NEXTAUTH_URL` از `https://panel.aatilis.ir` (دیگر معتبر نیست) به `https://panel.uzify.ir`
- [ ] بعد از تغییر، فقط نیاز به `docker compose up -d` با env جدید — نیاز به rebuild image نیست

## Env (onboarding-uzify — وقتی ساخته شد)

- [ ] `NEXT_PUBLIC_PANEL_API_BASE_URL=https://panel.uzify.ir` (یا نام مشابه) — برای این‌که فرانت بدونه API کجاست
- [ ] بدون نیاز به `DATABASE_URL`، `NEXTAUTH_SECRET`، یا هر env مرتبط با auth/DB

## CORS (روی aatilis-panel)

- [ ] Origin مجاز: `https://uzify.ir` (prod)، `http://localhost:<port onboarding dev>` (dev)
- [ ] `Access-Control-Allow-Credentials: true`
- [ ] پاسخ صحیح به `OPTIONS` preflight برای `/api/auth/signup`, `/api/auth/register`, `/api/sites`

## Docker/Build (وقتی onboarding-uzify ساخته شد)

- [ ] target جدید در `docker/docker-bake.hcl`
- [ ] profile جدید در `docker-compose.prod.yml` (بدون db/redis — استاتیک)
- [ ] `scripts/deploy/turbo-build.sh` و `scripts/deploy/deploy.sh` — اضافه کردن `onboarding-uzify` به لیست appهای معتبر (`VALID_SERVICES`/`case "$APP"`)

## Smoke Test (بعد از هر مرحله)

- [ ] `https://panel.uzify.ir/api/health` → 200
- [ ] `https://panel.uzify.ir/signin` → لاگین واقعی کار کنه
- [ ] `https://uzify.ir` → صفحه‌ی مارکتینگ (بعد از UZ-04/UZ-05)
- [ ] ثبت‌نام واقعی از `uzify.ir` → `User` واقعی در `aatilis_db` ساخته بشه
- [ ] بعد از ثبت‌نام → redirect درست به `panel.uzify.ir`
