# Onboarding Uzify — Tasks

> منبع فعال sessionهای بعدی. هر تسک تقریباً یک session است. قبل از شروع هر تسک، [`../architecture/OVERVIEW.md`](../architecture/OVERVIEW.md) رو بخون.

## وضعیت فعلی

هیچ‌کدام از تسک‌های زیر شروع نشده. تصمیمات معماری (بدون DB، CORS الگوی shaback، ساب‌دامین `panel.` نه `app.`) قبلاً گرفته شده و در `architecture/OVERVIEW.md` ثبت شده — سراغش نرو دوباره تصمیم بگیری، فقط پیاده‌سازی کن.

## 🔴 اولویت ۱ — زیرساخت دامنه (پیش‌نیاز همه‌چیز)

### UZ-01 — راه‌اندازی `panel.uzify.ir` (جایگزین `panel.aatilis.ir` حذف‌شده)

**چرا:** `panel.aatilis.ir` قبلاً به‌عنوان یک vhost خام (بیرون از دیتابیس sites خود aaPanel) دستی ساخته شده بود و توسط پاک‌سازی خودکار aaPanel حذف شد. `uzify.ir` (و زیردامنه‌هاش) باید این بار **از طریق خود aaPanel** (site واقعی، نه فایل دستی) ثبت بشن تا دوباره پاک نشن.

**Checklist:**

- [ ] بررسی این‌که `uzify.ir` (site id=87 در aaPanel، از قبل ثبت‌شده) زیردامنه‌ی `panel.uzify.ir` رو هم پشتیبانی می‌کنه یا باید به‌عنوان site جدا (زیردامنه) در aaPanel اضافه بشه
- [ ] صدور SSL واقعی برای `panel.uzify.ir` از طریق مکانیزم خود aaPanel (Let's Encrypt) — نه دستی مثل قبل
- [ ] تنظیم reverse proxy روی `panel.uzify.ir` به `127.0.0.1:3016` (همون container فعلی `atlas-aatilis-panel-prod`) — **از طریق site management خود aaPanel**، نه فایل conf دستی
- [ ] به‌روزرسانی `.env.production`: `AATILIS_NEXTAUTH_URL=https://panel.uzify.ir`، `NEXT_PUBLIC_APP_URL` (از طریق همین متغیر ست می‌شه)
- [ ] redeploy `aatilis-panel` (فقط env عوض شده، نیاز به rebuild image نیست — فقط `docker compose up -d` با env جدید)
- [ ] تست: `/api/health`، `/signin`، لاگین واقعی روی `https://panel.uzify.ir`
- [ ] تصمیم: آیا لینکی از `panel.aatilis.ir` قدیم لازمه (اگر جایی bookmark/ایندکس شده) یا چون هیچ‌وقت واقعاً عمومی/ایندکس نشده، نیازی به redirect نیست

### UZ-02 — SSL + پروکسی برای `uzify.ir` (root، برای onboarding-uzify)

**چرا:** الان فقط static placeholder (`404.html`/`502.html`) داره؛ باید به container اپ جدید (بعد از UZ-03) پروکسی بشه.

**Checklist:**

- [ ] صدور SSL واقعی برای `uzify.ir` از aaPanel (Let's Encrypt)
- [ ] تعیین پورت prod برای `onboarding-uzify` (پیشنهاد: دنبال آخرین پورت استفاده‌شده در `docker-compose.prod.yml` بگرد، یکی بالاتر بردار)
- [ ] reverse proxy `uzify.ir` → `127.0.0.1:<PORT>` از طریق site management خود aaPanel

## 🟠 اولویت ۲ — CORS روی aatilis-panel

### UZ-03 — CORS برای origin `uzify.ir` روی endpointهای عمومی aatilis-panel

**چرا:** `onboarding-uzify` باید بتونه `POST /api/auth/signup`, `/api/auth/register`, `POST /api/sites` رو از یک origin دیگه صدا بزنه. جزئیات کامل الگو (مرجع: shaback) در [`../architecture/OVERVIEW.md`](../architecture/OVERVIEW.md#مسئله-ی-cors-چون-دو-ساب-دامین-جدا-هستند).

**Checklist:**

- [ ] `apps/aatilis-panel/middleware.ts` (یا per-route handler) — اضافه کردن CORS برای allowlist صریح (`https://uzify.ir`, dev origin محلی)
- [ ] `Access-Control-Allow-Credentials: true` + پاسخ صحیح به `OPTIONS` preflight
- [ ] **هرگز `Access-Control-Allow-Origin: *`** — باید صریح باشه چون credentials رد و بدل می‌شه
- [ ] تست واقعی: یک curl/فرانت تستی از origin دیگه (نه از خود پنل) به یکی از این endpointها

## 🟡 اولویت ۳ — اسکلت اپ

### UZ-04 — ساخت `apps/onboarding-uzify`

**Checklist:**

- [ ] Next.js پروژه‌ی سبک، بدون Prisma/دیتابیس اختصاصی، بدون NextAuth (فقط fetch به API های پنل)
- [ ] استفاده از `@atlas/ui` برای رنگ/فونت/توکن‌های برند Uzify (لوگو/فاویکون که در `aatilis-panel` ساخته شده رو به‌عنوان مرجع ببین)
- [ ] اضافه کردن به `docker/docker-bake.hcl` (یک target جدید، مثل الگوی ۶ appهای موجود)
- [ ] اضافه کردن profile در `docker-compose.prod.yml` (بدون نیاز به db/redis — استاتیک است)
- [ ] `.claude/launch.json` برای پیش‌نمایش local dev (اگر لازم شد)
- [ ] پورت dev اختصاصی (چک کن با پورت‌های موجود تداخل نداشته باشه)

## 🟢 اولویت ۴ — محتوا و flow

### UZ-05 — صفحات مارکتینگ

- [ ] هوم‌پیج (پیشنهاد فروش، ویژگی‌ها، CTA ثبت‌نام)
- [ ] صفحه‌ی قیمت‌گذاری (پلن‌ها — از مدل `Subscription`/`PlanType` موجود در aatilis-panel الهام بگیر، هاردکد نکن چیزی که با پلن‌های واقعی هم‌خوانی نداره)
- [ ] (اختیاری فاز بعد) بلاگ

### UZ-06 — Wizard ثبت‌نام + انتخاب نوع سایت

- [ ] فرم ثبت‌نام → `POST /api/auth/signup` روی `panel.uzify.ir` (cross-origin، به کمک UZ-03)
- [ ] انتخاب نوع سایت / اطلاعات اولیه → `POST /api/sites`
- [ ] مدیریت خطا: چون این call ها cross-origin هستن، پیام خطای شبکه رو واضح نشون بده (نه فقط "خطای عمومی")

### UZ-07 — Session Handoff (نسخه‌ی اول: ساده)

- [ ] بعد از signup موفق → redirect به `https://panel.uzify.ir/signin` (کاربر یک‌بار دیگه لاگین می‌کنه)
- [ ] (فاز بعد، نه الان) token-based handoff — طبق طرح در `architecture/OVERVIEW.md`

## ✅ Definition of Done برای کل این فاز

- [ ] `uzify.ir` صفحه‌ی مارکتینگ واقعی نشون می‌ده (نه placeholder)
- [ ] ثبت‌نام از `uzify.ir` واقعاً یک `User` واقعی در دیتابیس `aatilis_db` می‌سازه
- [ ] بعد از ثبت‌نام، کاربر به `panel.uzify.ir` می‌رسه و می‌تونه لاگین کنه
- [ ] `panel.uzify.ir` (نه دیگه `panel.aatilis.ir`) دامنه‌ی رسمی پنله، با SSL واقعی و ثبت درست در aaPanel (تا دوباره پاک نشه)
