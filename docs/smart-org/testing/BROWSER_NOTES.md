---
app: smart-org
owner role: impl-tester
dev url/port: http://localhost:3029
updated: ۱۴۰۵/۰۸/۰۶
---

# دفترچهٔ تست مرورگری — smart-org

هر نکته حداکثر دو سطر، تاریخ‌دار، تازه‌ترین بالای همان بخش. لاگ خام اینجا کپی نشود.
وقتی این فایل از ۸KB رد شد، قدیمی‌ترین بخش را عیناً به `BROWSER_NOTES-archive.md`
منتقل کن و یک سطر اشاره‌گر جایش بگذار.

## ورود در dev

- ۱۴۰۵/۰۸/۰۶: `/login` فرم `input[name=mobile]` + `input[name=password]` + `signIn('password',{redirect:false})`؛ موفق ⇒ `/dashboard`. OWNER=۰۹۱۲۰۰۰۰۰۰۱، MEMBER=۰۹۱۲۰۰۹۰۰۰۲، رمز هر دو `atlas1234`.
- کنسول device-pin ندارد به‌صورت پیش‌فرض در storageState تازه؛ باید دستی enroll شود (زیر).

## selector های پایدار

- فرم ورود: `input[name=mobile]`, `input[name=password]`, `button[type=submit]`.
- متن رصدشده روی `/dashboard/chat`: «گفتگوها» (همه)، «سشن‌های کنسول» (فقط OWNER با دستگاه pin‌شده).

## داده‌ی seed

- OWNER=۰۹۱۲۰۰۰۰۰۰۱ / MEMBER=۰۹۱۲۰۰۹۰۰۰۲ / رمز `atlas1234` (`apps/smart-org/lib/ai/__checks__/fixtures.ts`).
- سشن کنسول نمونه برای attach: `TSTW-M1` ردیف `45c440a2`.

## تله‌ها

- ۱۴۰۵/۰۸/۰۹: resize به 360px با state قبلی گاهی به فهرست (rail) برمی‌گردد نه thread؛ باید با URL کامل `?c=<id>` navigate کرد تا thread مستقیم باز شود. دکمه‌ی mobile پنل کناری متن جدا دارد: `نمایش پنل سشن` (نه «نمایش پنل» دسکتاپ).
- ۱۴۰۵/۰۸/۰۹: «جدید» واقعی برای ریل/thread دکمه‌ی «گفتگوی تازه» است، نه «نوبت تازه» — آن یکی دیالوگ انتخاب نقش برای wake/جانشین‌سازی باز می‌کند (سهمیه‌دار، با احتیاط).
- ۱۴۰۵/۰۸/۰۹: session پیش‌فرض دسکتاپ (بدون `?c=`) خودش TSTW-M1 است (`c=cmvrcwegs000jqt9yu4mp3c59`, «آزمون بیدارشدن (TSTW-M1) · zeynali», پوشه `/tmp/tstw`) — دیگر لازم نیست با psql دنبالش گشت.
- ۱۴۰۵/۰۸/۲۸: `console_unlock` کوکی ی storageState بعد چند روز منقضی می‌شود؛ هر فعل نوشتنی (ارسال پیام، wake) دیالوگ «باز کردن کنسول» را دوباره باز می‌کند؛ درخواست مکرر OTP با پیام قرمز «تعداد درخواست‌های کد... بیش از حد مجاز» rate-limit می‌شود — چند دقیقه صبر کن.
- ۱۴۰۵/۰۸/۲۸: دکمه‌ی واقعی «جداکردن» ی سر-هدر گفتگو خودش کاری نمی‌کند؛ کلیکش دیالوگ «انتخاب سشن کنسول» را باز می‌کند که آن تو یک دکمه‌ی قرمز «جداکردن» کنار سشن متصل هست — همان را بزن.
- ۱۴۰۵/۰۸/۲۸: در 1280px/360px، `textarea`/دکمه‌ی «ارسال» واقعی گفتگو با `getByText('ارسال')` چندتایی می‌خورَد چون یک پنل مخفی ادمین (فهرست کل سشن‌های claude agents، با دکمه‌های توقف/جانشین/بیدار کردن/ارسال پیام) همیشه در DOM همان صفحه هست؛ باید با `xpath=//textarea/ancestor::div[1]` اسکوپ کرد.
- `signIn`/NextAuth روی این dev با `NEXTAUTH_URL=...:3019` پیکربندی شده؛ `/api/console/*` فقط Origin ی `3019`/`3919` را قبول می‌کند حتی وقتی اپ روی ۳۰۲۹ سرو می‌شود — با مرورگر معمولی روی ۳۰۲۹، فعل‌های POST کنسول با «origin نامعتبر» ۴۰۳ می‌خورند؛ برای pin/unlock باید هدر `Origin: http://localhost:3019` دستی فرستاده شود (curl) یا اصلاً از ۳۰۱۹ باز شود.
- `GET /api/console/sessions` بی دستگاه pin‌شده ⇒ ۴۰۴ حتی برای OWNER؛ enroll با `x-console-nonce` (از `GET /api/console/nonce`، یک‌بارمصرف — برای send و unlock دو نانس جدا لازم است) + کد OTP از جدول `OTP` (دیتابیس `smart_org_db`, `docker exec atlas-postgres-dev psql -U atlas -d smart_org_db`).
- `flow-check.mjs` سقف ۲ اسکرین‌شات **در کل اجرا** دارد نه هر فلو؛ و viewport/header-override ندارد (موبایل ۳۶۰px و spoof-Origin از مسیر آن ممکن نیست).

## هشدار نادرست

- ۱۴۰۵/۰۸/۰۶: `expectNoConsoleErrors` روی `/dashboard/chat` fail می‌شود چون `favicon.ico` ۴۰۴ می‌دهد — بی‌ربط به کد اپ، نادیده بگیر.

## فایل‌های flows

- `docs/smart-org/testing/flows/wave-17-18.json` — ورود OWNER/MEMBER + ریل گفتگو (قبل از pin دستگاه).
- `docs/smart-org/testing/flows/wave-17-18b.json` — ریل OWNER بعد از pin دستگاه (storageState بارگذاری‌شده با کوکی‌های `console_device`/`console_unlock`).

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- ۱۴۰۵/۰۸/۰۹ — تست پایانی پاکت روی 3019 (sha بررسی نشد، selector `workshop-side-panel` تایید sync کارت ۵۳): بند۱ tech01 ok؛ بند۲ پنل کناری ۵۳ ok (۱۲۸۰ toggle + موبایل Sheet)؛ بند۳ (۵۰ب) ok: ۳۶۰px `scrollWidth`=۳۶۰ (قبلاً ۱۰۸۷ بود، رفع شده)، ۷۶۸px `scrollWidth`=۷۶۸ + سایدبار با toggle `aria-label="پنهان کردن فهرست"`/«نمایش فهرست» کار می‌کند؛ بند۴ (۵۱/۵۲) ok: `workshop-rail`+`workshop-thread` هر دو حاضرند، toggle ریل کار می‌کند، «گفتگوی تازه»⇒انتخاب ایستگاه⇒composer تازه («اولین پیام را بنویسید») باز می‌شود (پیام واقعی نفرستادم). «نوبت تازه» دکمه‌ی دیگری است (wake نقش، سهمیه‌دار) — با آن اشتباه نشود. بند۶ ok: ۳۰s روی `/dashboard/chat` صفر خطای کنسول. بند۵ (موج C) به‌خاطر سقف نوبت نسنجیده ماند.
- ۱۴۰۵/۰۸/۰۶ — موج ۱۷/۱۸ (کارت‌های ۴۵/۴۶): ریل OWNER (هر دو بخش) و MEMBER (فقط گفتگوها، ۴۰۴ کنسول) ok؛ ۳۰s بی «Maximum update depth». کارت ۵۰ بخشی نسنجیده (پایین).
- ۱۴۰۵/۰۸/۲۸ — verify ۴۵/۴۶/۴۸/۵۰+پل۴۹ روی پنل 3019 (sha gate ۴۰۳ ss-parse، نسنجیده بماند): attach (دیالوگ «انتخاب سشن کنسول» ⇒ TSTW-M1 ⇒ «متصل» + reload-persist) ok؛ MEMBER بدون «اتصال به سشن»/«سشن‌های کنسول» ok؛ 360px: `scrollWidth`=۱۰۸۷ (overflow واقعی، main خودش هم ۱۰۸۷) + اسکرین‌شات سفید خالی — **یافته**، گزارش شد نه رفع. پیام کوتاه/wake/۴۲۹ و detach/UsageRecord به‌خاطر rate-limit OTP نسنجیده ماند.
