# Phase 3: Authentication & Environment - تکمیل بخشی ✅

> یادداشت sync ۱۴۰۵/۰۴/۲۸: بخش «Zibal / SMS.ir / WooCommerce خالی‌اند» وضعیت همان زمان این فاز بود و بعداً رفع شده است. وضعیت فعال فعلی در [`../ROADMAP.md`](../ROADMAP.md) و [`../tasks/TASKS.md`](../tasks/TASKS.md) آمده: Zibal، SMS.ir و WooCommerce webhook در monorepo پیاده‌سازی شده‌اند، اما تست عملیاتی و تکمیل business flowها هنوز باز است.

## کارهای انجام شده

### 1. دیتابیس (بلوکر واقعی که کشف شد)
- ⚠️ برخلاف ادعای `ROADMAP.md`/`TASKS.md`، دیتابیس `aatilis_db` اصلاً وجود نداشت (فقط schema آماده بود، هیچ‌وقت push نشده بود).
- ✅ دیتابیس ساخته شد و schema با `db push` روی آن اعمال شد.
- ✅ طبق `docs/core/DATABASE_MIGRATIONS.md`، بعد از `db push` یک migration واقعی هم ساخته و baseline شد (`packages/core/database/prisma/aatilis/migrations/20260714095238_init/`) — بدون از دست رفتن داده — تا از این به بعد اپ از تاریخچه‌ی migration استاندارد پیروی کند، نه فقط `db push`.

### 2. Authentication
- ✅ NextAuth از قبل به‌صورت کامل پیاده‌سازی شده بود (`app/api/auth/[...nextauth]/auth-options.ts`, `middleware.ts`, صفحات `(auth)/signin` و غیره) — نیازی به بازنویسی نبود.
- ✅ اسکریپت seed ادمین ساخته شد: `packages/core/database/prisma/aatilis/seed.ts` (الگوی مشابه `ai-print`/`etebar`)، به `db:seed:aatilis` در `packages/core/database/package.json` وصل شده بود ولی فایلش وجود نداشت.
  - کاربر seed شده: `admin@aatilis.ir` / رمز در فایل seed
- ✅ جریان signin → middleware redirect → dashboard → signout در مرورگر تست شد و درست کار می‌کند.

### 3. باگ واقعی پیدا و رفع شد: Hydration Mismatch در ScreenLoader
- در حین تست، خطای "Recoverable Error: Hydration failed" روی هر صفحه‌ی protected دیده شد (`ScreenLoader` از `@atlas/ui`، متن "Loading..." سرور در برابر "در حال بارگذاری..." کلاینت).
- ریشه: `providers/i18n-provider.tsx` این اپ، i18next رو داخل `useEffect` (فقط کلاینت، async) init می‌کرد، برخلاف الگوی `etebar`/`mizban` که init رو **sync در module scope** انجام می‌دن (چون resource ها از قبل bundle شدن، نیازی به async نیست).
- ✅ رفع شد با پیاده‌سازی همون الگوی اثبات‌شده‌ی etebar/mizban در `providers/i18n-provider.tsx` این اپ.
- ✅ به همراه این، گپ شناخته‌شده‌ی اولویت ۲ در `ROADMAP.md` (نسخه‌ی قدیمی‌تر `i18next`/`react-i18next`) هم برطرف شد — نسخه‌ها به `^26.0.10` / `^17.0.7` (هم‌راستا با بقیه‌ی اپ‌ها) آپدیت شدند.

### 4. Environment Variables
`.env.example` در برابر استفاده‌ی واقعی `process.env.*` در کد چک شد (`grep` سراسری). موارد پیدا و رفع شده:
- ❌→✅ **باگ واقعی**: کد S3/MinIO (`lib/s3-client.ts`, `lib/s3-upload.ts`) متغیرهای `STORAGE_*` رو می‌خوند که هیچ‌جا (نه در `.env.example`، نه در `docker-compose.dev.yml`) ست نمی‌شدن — یعنی آپلود فایل بی‌صدا با مقادیر پیش‌فرض خالی کار می‌کرد. به `MINIO_*` (که واقعاً در docker-compose ست شده) اصلاح شد.
- ❌→✅ **باگ واقعی**: دو نام مختلف برای مسیر www-root آاپنل — `AAPANEL_WWW_ROOT` در `lib/file-manager-path.ts` در برابر `AAPANEL_WWWROOT` در `lib/aapanel-client.ts`/`lib/site-sync.ts`. یکسان‌سازی شد روی `AAPANEL_WWWROOT`.
- ❌→✅ مغایرت مستندات: `.env.example` می‌گفت `AAPANEL_KEY`/`SMTP_PASSWORD` ولی کد `AAPANEL_API_KEY`/`SMTP_PASS` می‌خونه — `.env.example` اصلاح شد.
- ✅ متغیرهای مستندنشده اضافه شدند: `AAPANEL_WWWROOT`, `SSH_*` (sync سایت مستقیم SSH)، `ARCAPTCHA_SITE_KEY`، `ADMIN_DEV_EMAIL` (dev auth bypass)، `NEXT_PUBLIC_MAIN_SITE_URL`, `NEXT_PUBLIC_BASE_PATH`, `PHPMYADMIN_URL`, `STORAGE_CDN_URL`.

### 5. تست یکپارچگی API — نتیجه: دو کلاینت واقعی، سه پیاده‌سازی‌نشده
- ✅ **aaPanel** (`lib/aapanel-client.ts`, ۷۰۸ خط) و **IranServer** (`lib/apis/iranserver.ts`, ۳۴۳ خط): پیاده‌سازی واقعی دارند، الان به env varهای درست وصل‌اند.
- ❌ **Zibal** (`lib/apis/zibal.ts`)، **SMS.ir** (`lib/apis/sms-ir.ts`)، **WooCommerce webhook** (`lib/apis/woocommerce.ts`): فایل‌ها **کاملاً خالی**‌اند. route های `app/api/payment/zibal/{request,verify}` و webhook مربوطه هم پیاده‌سازی ندارند. `app/api/sms/route.ts` فقط template های دیتابیس رو مدیریت می‌کنه، هرگز واقعاً SMS نمی‌فرسته.
- بدتر: پکیج‌های مشترک `@aatilis/{zibal,sms,iranserver}` (که در `package.json` این اپ به‌عنوان dependency ذکر شدن) هم فقط placeholder هستن (`export {}`, کامنت "will be implemented in Phase 3 & 5") و هیچ‌جا import نمی‌شن — منطق واقعی aaPanel/IranServer به‌جای این پکیج‌های مشترک، لوکال داخل اپ نوشته شده (مغایر با Rule 0 در `AGENT_TEMPLATE.md`، ولی رفعش scope بزرگ‌تری داره).
- این یافته به‌عنوان یک تسک جدا (`task_556dce36`) فلگ شد، چون پیاده‌سازی درگاه پرداخت واقعی (Zibal) نیاز به بررسی دقیق‌تر و تست sandbox داره.

### 6. بررسی UI
- Layout مترونیک، RTL، و dark mode از `@atlas/ui` مشترک میان همه‌ی اپ‌ها میاد (همون زیرساخت تست‌شده در etebar/mizban) — نیازی به بازبینی سنگین جداگانه نبود.
- بعد از رفع باگ hydration، صفحه‌ی dashboard/sites بدون خطا و بدون overlay رندر می‌شه.

## هنوز باز — بلوکرهای باقی‌مانده برای production
- Zibal / SMS.ir / WooCommerce webhook (فلگ‌شده، `task_556dce36`)
- Dockerfile production و یکپارچه‌سازی با `docker-compose.prod.yml`
- بررسی کامل همه‌ی route های UI (این پاس فقط dashboard/sites رو عمیق چک کرد)

---

**تاریخ:** ۱۴۰۵/۰۴/۲۴
