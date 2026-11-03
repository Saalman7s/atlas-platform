# آرشیو دفترچهٔ تست مرورگری — smart-org

محتوای عیناً منتقل‌شده از `BROWSER_NOTES.md` وقتی آن فایل از ۸KB رد شد.

## سابقه‌ی موج‌ها (قدیمی)

- ۱۴۰۵/۰۸/۰۹ — تست پایانی پاکت روی 3019 (sha بررسی نشد، selector `workshop-side-panel` تایید sync کارت ۵۳): بند۱ tech01 ok؛ بند۲ پنل کناری ۵۳ ok (۱۲۸۰ toggle + موبایل Sheet)؛ بند۳ (۵۰ب) ok: ۳۶۰px `scrollWidth`=۳۶۰ (قبلاً ۱۰۸۷ بود، رفع شده)، ۷۶۸px `scrollWidth`=۷۶۸ + سایدبار با toggle `aria-label="پنهان کردن فهرست"`/«نمایش فهرست» کار می‌کند؛ بند۴ (۵۱/۵۲) ok: `workshop-rail`+`workshop-thread` هر دو حاضرند، toggle ریل کار می‌کند، «گفتگوی تازه»⇒انتخاب ایستگاه⇒composer تازه («اولین پیام را بنویسید») باز می‌شود (پیام واقعی نفرستادم). «نوبت تازه» دکمه‌ی دیگری است (wake نقش، سهمیه‌دار) — با آن اشتباه نشود. بند۶ ok: ۳۰s روی `/dashboard/chat` صفر خطای کنسول. بند۵ (موج C) به‌خاطر سقف نوبت نسنجیده ماند.
- ۱۴۰۵/۰۸/۰۶ — موج ۱۷/۱۸ (کارت‌های ۴۵/۴۶): ریل OWNER (هر دو بخش) و MEMBER (فقط گفتگوها، ۴۰۴ کنسول) ok؛ ۳۰s بی «Maximum update depth». کارت ۵۰ بخشی نسنجیده (پایین).
- ۱۴۰۵/۰۸/۲۸ — verify ۴۵/۴۶/۴۸/۵۰+پل۴۹ روی پنل 3019 (sha gate ۴۰۳ ss-parse، نسنجیده بماند): attach (دیالوگ «انتخاب سشن کنسول» ⇒ TSTW-M1 ⇒ «متصل» + reload-persist) ok؛ MEMBER بدون «اتصال به سشن»/«سشن‌های کنسول» ok؛ 360px: `scrollWidth`=۱۰۸۷ (overflow واقعی، main خودش هم ۱۰۸۷) + اسکرین‌شات سفید خالی — **یافته**، گزارش شد نه رفع. پیام کوتاه/wake/۴۲۹ و detach/UsageRecord به‌خاطر rate-limit OTP نسنجیده ماند.

## تله‌ها (قدیمی)

- `signIn`/NextAuth روی این dev با `NEXTAUTH_URL=...:3019` پیکربندی شده؛ `/api/console/*` فقط Origin ی `3019`/`3919` را قبول می‌کند حتی وقتی اپ روی ۳۰۲۹ سرو می‌شود — با مرورگر معمولی روی ۳۰۲۹، فعل‌های POST کنسول با «origin نامعتبر» ۴۰۳ می‌خورند؛ برای pin/unlock باید هدر `Origin: http://localhost:3019` دستی فرستاده شود (curl) یا اصلاً از ۳۰۱۹ باز شود.
- `GET /api/console/sessions` بی دستگاه pin‌شده ⇒ ۴۰۴ حتی برای OWNER؛ enroll با `x-console-nonce` (از `GET /api/console/nonce`، یک‌بارمصرف — برای send و unlock دو نانس جدا لازم است) + کد OTP از جدول `OTP` (دیتابیس `smart_org_db`, `docker exec atlas-postgres-dev psql -U atlas -d smart_org_db`).
- `flow-check.mjs` سقف ۲ اسکرین‌شات **در کل اجرا** دارد نه هر فلو؛ و viewport/header-override ندارد (موبایل ۳۶۰px و spoof-Origin از مسیر آن ممکن نیست).

- `GET /api/console/sessions` بی دستگاه pin‌شده ⇒ ۴۰۴ حتی برای OWNER؛ enroll با `x-console-nonce` (از `GET /api/console/nonce`، یک‌بارمصرف) + کد OTP از جدول `OTP` (دیتابیس `smart_org_db`).
- `flow-check.mjs` سقف ۲ اسکرین‌شات **در کل اجرا** دارد نه هر فلو؛ و viewport/header-override ندارد (موبایل ۳۶۰px و spoof-Origin از مسیر آن ممکن نیست) — برای این‌ها Playwright مستقیم (resolve از `packages/core/scraper`) بزن.
- ۱۴۰۵/۰۸/۰۹: resize به 360px با state قبلی گاهی به فهرست (rail) برمی‌گردد نه thread؛ باید با URL کامل `?c=<id>` navigate کرد تا thread مستقیم باز شود. دکمه‌ی mobile پنل کناری متن جدا دارد: `نمایش پنل سشن` (نه «نمایش پنل» دسکتاپ).
- ۱۴۰۵/۰۸/۰۹: «جدید» واقعی برای ریل/thread دکمه‌ی «گفتگوی تازه» است، نه «نوبت تازه» — آن یکی دیالوگ انتخاب نقش برای wake/جانشین‌سازی باز می‌کند (سهمیه‌دار، با احتیاط).
- ۱۴۰۵/۰۸/۰۹: session پیش‌فرض دسکتاپ (بدون `?c=`) خودش TSTW-M1 است (`c=cmvrcwegs000jqt9yu4mp3c59`, «آزمون بیدارشدن (TSTW-M1) · zeynali», پوشه `/tmp/tstw`) — دیگر لازم نیست با psql دنبالش گشت.
