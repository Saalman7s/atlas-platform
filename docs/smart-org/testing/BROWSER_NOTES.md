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
- ۱۴۰۵/۰۸/۰۶ — موج ۱۷/۱۸ (کارت‌های ۴۵/۴۶): ریل OWNER (هر دو بخش) و MEMBER (فقط گفتگوها، ۴۰۴ کنسول) ok؛ ۳۰s بی «Maximum update depth». کارت ۵۰ بخشی نسنجیده (پایین).
