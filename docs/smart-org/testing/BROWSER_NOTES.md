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

- ۱۴۰۵/۰۸/۲۰ (اجرای سوم): سقف OTP پاک شد ولی گیت شا هنوز بی‌pid است روی پنل 3019 (`saeed` uid مالک نیست)؛ جریان PM باز هم نسنجیده ماند — نیاز به root برای گیت (پایین).
- ۱۴۰۵/۰۸/۲۰: ورود دو مرحله‌ای است (رمز ⇒ OTP). **تله:** `sendConsoleOTP` سقف ۵ درخواست در ساعت برای هر موبایل دارد (`lib/console/auth/otp.ts`)؛ بیش از آن پاسخ `success:false` با «بیش از حد مجاز» و UI روی فرم رمز می‌ماند — باگ نیست. یک بار وارد شو و storage state را نگه دار؛ در dev ردیف‌های `OTP` ی ساعت اخیر همان موبایل را پاک کن تا سقف باز شود.
- ۱۴۰۵/۰۸/۱۳: حساب واقعی tech01 (۰۹۱۲۳۷۷۴۲۲۶، linuxUser=tech01) رمز فیکسچر `atlas1234` را نپذیرفت؛ رمز واقعی را فقط خودش/سعید دارد — حدس نزن.
- ۱۴۰۵/۰۸/۰۶: `/login` فرم `input[name=mobile]` + `input[name=password]` + `signIn('password',{redirect:false})`؛ موفق ⇒ `/dashboard`. OWNER=۰۹۱۲۰۰۰۰۰۰۱، MEMBER=۰۹۱۲۰۰۹۰۰۰۲، رمز هر دو `atlas1234`.
- کنسول device-pin ندارد به‌صورت پیش‌فرض در storageState تازه؛ باید دستی enroll شود (زیر).

## selector های پایدار

- فرم ورود: `input[name=mobile]`, `input[name=password]`, `button[type=submit]`.
- متن رصدشده روی `/dashboard/chat`: «گفتگوها» (همه)، «سشن‌های کنسول» (فقط OWNER با دستگاه pin‌شده).

## داده‌ی seed

- OWNER=۰۹۱۲۰۰۰۰۰۰۱ / MEMBER=۰۹۱۲۰۰۹۰۰۰۲ / رمز `atlas1234` (`apps/smart-org/lib/ai/__checks__/fixtures.ts`).
- سشن کنسول نمونه برای attach: `TSTW-M1` ردیف `45c440a2`.

## تله‌ها

- ۱۴۰۵/۰۸/۱۴: «گفتگوی تازه» ابتدا دیالوگ انتخاب ایستگاه باز می‌کند (`text=ایستگاه zeynali` را بزن)؛ بی این کلیک، fill/Enter روی textarea پیام را در همان گفتگوی قبلاً باز شده می‌نویسد نه گفتگوی تازه.
- ۱۴۰۵/۰۸/۱۴: جدول `/dashboard/users` و `/dashboard/org-chart` موبایل را با رقم فارسی (۰۹۱۲…) نشان می‌دهند نه ASCII؛ regex سنجش باید رقم فارسی را هم بپذیرد یا قبلش map کند.
- ۱۴۰۵/۰۸/۱۴: رمز تصادفی دموِ OWNER را فقط با اسکریپت یک‌بارمصرف بیرون از ریپو (env var، نه فایل) به کار ببر؛ فقط storageState (کوکی، بی رمز) را در `docs/smart-org/testing/state/` ذخیره کن.
- ۱۴۰۵/۰۸/۱۳: دکمه‌ی «ارسال» واقعی را force-click هم گاهی واقعاً کلیک نمی‌کند (DOM تغییر می‌کند ولی چیزی ارسال نمی‌شود)؛ `textarea.press('Enter')` بعد از fill قابل‌اعتمادتر است.
- ۱۴۰۵/۰۸/۱۳: کلیک دستی MCP روی فرم ورود گاهی بی‌خطا به `/login?mobile=…` برمی‌گردد (ظاهراً سشن/HMR کهنه)؛ `flow-check.mjs` با همان سلکتورها موفق بود — برای ورود همیشه از runner استفاده کن.
- ۱۴۰۵/۰۸/۲۸: در 1280px/360px، `textarea`/دکمه‌ی «ارسال» واقعی گفتگو با `getByText('ارسال')` چندتایی می‌خورَد چون یک پنل مخفی ادمین (فهرست کل سشن‌های claude agents، با دکمه‌های توقف/جانشین/بیدار کردن/ارسال پیام) همیشه در DOM همان صفحه هست؛ باید با `xpath=//textarea/ancestor::div[1]` اسکوپ کرد.
- ۱۴۰۵/۰۸/۱۳: کلیک مستقیم (حتی `{force:true}`) روی دکمه‌ی «ارسال» composer اثر نمی‌کند؛ فقط `Enter` در خودِ textarea واقعاً پیام را می‌فرستد.
- ۱۴۰۵/۰۸/۱۳: `/dashboard/console` با دستگاه pin‌شده از قصد به `/dashboard/chat` redirect می‌شود (مستند در `console-workspace.tsx`: «گیت باز ⇒ redirect»)؛ منوی واقعی: پیشخوان=`/dashboard/overview`، کاربران=`/dashboard/users` (نه `/dashboard/employees`). `/dashboard` خودش به آخرین گفتگو redirect می‌کند، صفحه‌ی مستقل نیست.
- نکات قدیمی‌تر (Origin کنسول، enroll/OTP، sha-gate بی‌pid، کوکی‌های منقضی) ⇒ `BROWSER_NOTES-archive.md`.

## هشدار نادرست

- نکات قدیمی‌تر (favicon.ico ۴۰۴) ⇒ `BROWSER_NOTES-archive.md`.

## فایل‌های flows

- `docs/smart-org/testing/flows/wave-17-18.json` — ورود OWNER/MEMBER + ریل گفتگو (قبل از pin دستگاه).
- `docs/smart-org/testing/flows/wave-17-18b.json` — ریل OWNER بعد از pin دستگاه (storageState بارگذاری‌شده با کوکی‌های `console_device`/`console_unlock`).
- `docs/smart-org/testing/flows/demo-readiness.json` — OWNER دمو (storageState `state/demo-owner.json`): پیشخوان/کاربران/org-chart/کنسول قفل. ویوپورت و چک «نباید-باشد» از این مسیر ممکن نیست (پایین).
- `docs/smart-org/testing/flows/pm.json` — موج مدیریت پروژه (SMO-M42 کارت ۱۰) روی پنل 3019 (CORE-M73)؛ فقط گام ورود، بقیه مسدود (گیت بی‌pid، پایین).

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- قدیمی‌تر یا مساوی ۱۴۰۵/۰۸/۱۲ (SMO-M25, تست پایانی ۰۸/۰۹) ⇒ `BROWSER_NOTES-archive.md`.
- ۱۴۰۵/۰۸/۲۰ — SMO-M42 کارت ۱۰ (مدیریت پروژه) روی پنل 3119، gate ok (de25a347 نیای HEAD): داده‌ی ماندهٔ کارگر قبلی در ERP (پروژه PROJ-0002 + ۲ تسک + ToDo) پیدا و پاک شد؛ جریان مرورگری مسدود ماند — گام اول ورود (رمز⇒OTP) UI را به مرحله‌ی کد نمی‌برد با این‌که سرور OTP می‌سازد؛ بقیه‌ی جریان (پروژه/تسک/کانبان/واگذاری/ساعت/اعلان) نسنجیده ماند.
- ۱۴۰۵/۰۸/۲۰ (اجرای سوم) — همان کارت روی 3019 (CORE-M73، HEAD شامل f5223594): سقف OTP رفع شد ولی گیت `--port 3019 --expect f5223594` باز هم exit۳ بی‌pid (پروسه‌ی ۳۰۱۹ مال کاربر دیگری است، `saeed` نه sudo NOPASSWD نه lsof/fuser دارد) — همان تله‌ی ۰۸/۱۲/۰۸/۲۸، این‌بار هم حل‌نشده؛ هیچ فلویی اجرا نشد.
- ۱۴۰۵/۰۸/۱۴ (SMO-M26/M27) و قدیمی‌تر ⇒ `BROWSER_NOTES-archive.md`.
