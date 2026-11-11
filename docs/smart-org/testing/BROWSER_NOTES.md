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

- ۱۴۰۵/۰۸/۲۰: چون challenge ی OTP فقط state کلاینت است (نه کوکی)، `flow-check.mjs` نمی‌تواند کد را وسط یک فلو از DB بخواند — ورود را یک‌بار با اسکریپت Playwright مستقیم (goto→fill→fill→click→psql OTP از DB→type→click submit) انجام بده و فقط storageState را نگه دار؛ بقیه‌ی فلو با `flow-check.mjs --flows` و `storageState.load` تمام سبز شد. (سقف ۵ OTP/ساعت هم بود، رفع شد — `lib/console/auth/otp.ts`.)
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

- ۱۴۰۵/۰۸/۲۰: `flow-check.mjs` `click` ندارد drag؛ تغییر وضعیت کانبان dnd-kit (`[data-slot=kanban-item-handle]`) فقط با `page.mouse.move/down/up` مستقیم قابل تست است، نه با runner.
- ۱۴۰۵/۰۸/۲۰: دکمه‌های Sheet/Dialog را با `role=button` انتخاب کن نه `text=` ساده (در فرم پروژه/تسک تطبیق اشتباه/بی‌اثر می‌داد)؛ بعد از بستن یک Sheet قبل از کلیک بعدی یک `goto` تازه بزن، overlay animation تا ۴۰۰ms کلیک را می‌بلعد.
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
- `docs/smart-org/testing/flows/pm.json` — موج مدیریت پروژه (SMO-M42 کارت ۱۰) روی 3019؛ ساخت پروژه+۲ تسک (با/بی مهلت)+واگذاری، با `storageState.load` (کد را جدا با اسکریپت بساز، بالا). سبز — پایین.

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- قدیمی‌تر یا مساوی ۱۴۰۵/۰۸/۱۲ (SMO-M25, تست پایانی ۰۸/۰۹) ⇒ `BROWSER_NOTES-archive.md`.
- ۱۴۰۵/۰۸/۲۰ (اجرای چهارم، گیت را مدیر با root سنجید: ۳۷f3e8b5، شامل f5223594) — SMO-M42 کارت ۱۰: `flow-check.mjs --flows pm.json` (بی `--port/--expect`) سبز: ساخت پروژه، تسک با مهلت/عدد هدف/خروجی (غیر-پیش‌نویس) + تسک بی مهلت (پیش‌نویس)، واگذاری (ToDo+Notification با لینک `/dashboard/projects/<id>/tasks` در DB تأیید شد). کانبان drag و ثبت ساعت جدا با Playwright مستقیم تأیید شد (runner drag ندارد، بالا). همه‌ی داده‌ی آزمون (۲ پروژه، ۸ تسک، ۱ Timesheet، ۳ ToDo، Notification/OTP) پاک شد.
- ۱۴۰۵/۰۸/۲۰ اجراهای اول تا سوم (نسنجیده) و ۱۴۰۵/۰۸/۱۴ (SMO-M26/M27) و قدیمی‌تر ⇒ `BROWSER_NOTES-archive.md`.
