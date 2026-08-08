# Onboarding Uzify — Deployment Checklist

> همراه با [`../tasks/TASKS.md`](../tasks/TASKS.md) پیش برو. آیتم‌های ✅ واقعاً انجام و تایید شده‌اند.

## دامنه‌ها

- [x] `uzify.ir` — site واقعی در aaPanel (id=87)؛ DNS واقعی از طریق آروان‌کلود به `193.151.145.132` وصل شد
- [x] `panel.uzify.ir` — از طریق API رسمی aaPanel ثبت شد (id=88, `project_type=proxy`)؛ SSL واقعی (Let's Encrypt) صادر شد
- [x] هر دو از طریق **site management خود aaPanel** ثبت شدن (نه فایل conf دستی) — درس گرفته‌شده از حذف خودکار `panel.aatilis.ir` رعایت شد
- [x] **retarget پروکسی `uzify.ir` از `127.0.0.1:3016` به `127.0.0.1:3017`** — `site?action=CreateProxy` روی این site خاص HTTP 404 داد (site قدیمی‌تر با مکانیزم غیرمدولار پیکربندی شده بود، نه include-based مثل `panel.uzify.ir`)؛ به‌جاش `proxy_pass` مستقیماً در `uzify.ir.conf` با `sed` عوض شد — چون site خودش (id=87) از قبل درست در aaPanel ثبت شده، این کار ریسک حذف خودکار نداره
- [x] **دامنه‌ی wildcard سایت‌های مشتری** (UZ-05) — `*.uzify.ir` → `193.151.145.132` روی آروان‌کلود؛ تایید با `dig +short test123.uzify.ir @8.8.8.8`. **بدون SSL wildcard جداگانه** — هر سایت SSL خودش رو لحظه‌ی ساخت از طریق `wp_helper.py` می‌گیره (HTTP-01 عادی، چون هر زیردامنه جداگانه resolve می‌شه)
- [x] هر DNS با resolver عمومی چک شد: `dig +short <domain> @8.8.8.8` (چک روی خود سرور production نتیجه‌ی گمراه‌کننده می‌دهد — درس UZ-01)

## Env (aatilis-panel)

- [x] `AATILIS_NEXTAUTH_URL` از `https://panel.aatilis.ir` (دیگر معتبر نبود) به `https://panel.uzify.ir` تغییر کرد
- [x] بعد از تغییر، فقط `docker compose up -d` با env جدید انجام شد — بدون rebuild image
- [x] `CORS_ALLOWED_ORIGINS` (comma-separated) — برای origin های اضافه مثل dev؛ `https://uzify.ir` در کد هاردکد است و به این env نیاز ندارد
- [x] **`AATILIS_PANEL_BASE_DOMAIN=uzify.ir`** (UZ-05) — در `.env.production` و `docker-compose.prod.yml` ست و تایید شد (`docker exec ... printenv`)
- [ ] `SSH_HOST` / `SSH_USER` / `SSH_PORT` / `SSH_PRIVATE_KEY` — بدون این‌ها `POST /api/sites` فقط رکورد `PENDING` می‌سازد و نصب واقعی انجام نمی‌شود. کاربر SSH باید بتواند بدون پسورد `sudo btpython …` اجرا کند
- [ ] (فاز ۲) `AATILIS_AI_SITE_ENABLED` — پیش‌فرض خاموش؛ فقط روی instance های Uzify روشن می‌شود
- [ ] (فاز ۲) کلید/base URL provider مدل — **فقط سمت پنل**، هرگز با پیشوند `NEXT_PUBLIC_`

## Env (onboarding-uzify — وقتی ساخته شد)

- [ ] `NEXT_PUBLIC_PANEL_API_BASE_URL=https://panel.uzify.ir` — برای این‌که فرانت بدونه API کجاست
- [ ] بدون `DATABASE_URL`، `NEXTAUTH_SECRET`، یا هر env مرتبط با auth/DB
- [ ] **هیچ کلید AI ای در این اپ نیست** — کل اجرای AI در پنل است (تصمیم `architecture/OVERVIEW.md`)

## CORS (روی aatilis-panel)

- [x] Origin مجاز: `https://uzify.ir` (هاردکد) + `CORS_ALLOWED_ORIGINS` برای dev
- [x] `Access-Control-Allow-Credentials: true`، هرگز `*`
- [x] پاسخ صحیح به `OPTIONS` preflight برای `/api/auth/signup`, `/api/auth/register`, `/api/sites`
- [ ] هر endpoint عمومی جدید (waitlist در UZ-09، وضعیت جاب در UZ-15، preview در UZ-20) باید **هم به `CORS_API_ROUTES` و هم به `matcher`** در `middleware.ts` اضافه شود — وگرنه preflight بی‌صدا fail می‌شود

## Docker/Build (UZ-04) ✅ انجام شد

- [x] `docker/prod/Dockerfile.static` (جدید، بدون Prisma) + target در `docker/docker-bake.hcl`
- [x] profile در `docker-compose.prod.yml` — بدون db/redis، bind به `127.0.0.1:3017:3000`
- [x] سرویس dev در `docker-compose.dev.yml` روی پورت **`3008`** (نه `3007` — `.claude/launch.json` از قبل آن را برای `payroll` رزرو کرده بود)
- [x] `scripts/deploy/turbo-build.sh` و `scripts/deploy/deploy.sh` — `onboarding-uzify` به `VALID_SERVICES`/`case "$APP"` اضافه شد
- [x] `/api/health` در خود اپ

## Smoke Test

- [x] `https://panel.uzify.ir/api/health` → 200
- [x] `https://panel.uzify.ir/signin` → 200
- [x] `https://uzify.ir` → صفحه‌ی مارکتینگ onboarding واقعی (نه پنل) — تایید شد با `curl`، هم `<title>` هم `/api/health` (`{"status":"ok","app":"onboarding-uzify"}`)
- [ ] ثبت‌نام واقعی از `uzify.ir` → `User` **و** `Subscription` در `aatilis_db` (اگر `Subscription` ساخته نشد یعنی به‌جای `register` از `signup` استفاده شده)
- [ ] handoff → لاگین در `panel.uzify.ir` → صفحه‌ی ساخت سایت با فیلدهای پرشده
- [ ] `Site` با `status = ACTIVE` (نه `PENDING` که یعنی SSH ست نیست، نه `FAILED`)
- [ ] زیردامنه‌ی سایت ساخته‌شده در مرورگر با HTTPS باز شود
- [ ] کل قیف روی موبایل واقعی (نه فقط devtools)
