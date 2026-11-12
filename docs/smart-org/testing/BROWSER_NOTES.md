---
app: smart-org
owner role: impl-tester
dev url/port: http://localhost:3029
updated: ۱۴۰۵/۰۸/۲۱
---

# دفترچهٔ تست مرورگری — smart-org

هر نکته حداکثر دو سطر، تاریخ‌دار، تازه‌ترین بالای همان بخش. لاگ خام اینجا کپی نشود.
وقتی این فایل از ۸KB رد شد، قدیمی‌ترین بخش را عیناً به `BROWSER_NOTES-archive.md`
منتقل کن و یک سطر اشاره‌گر جایش بگذار.

## ورود در dev

- ۱۴۰۵/۰۸/۲۱: پنل 3119 بعد از ری‌استارت و ریست ERPNext dev، سشن/کوکی storageState را باطل می‌کند — قبل از هر اجرا دوباره با اسکریپت OTP لاگین کن (بالا)؛ gate را هم دوباره بسنج چون pid/HEAD با ری‌استارت عوض می‌شود.
- ۱۴۰۵/۰۸/۲۰: چون challenge ی OTP فقط state کلاینت است (نه کوکی)، `flow-check.mjs` نمی‌تواند کد را وسط یک فلو از DB بخواند — ورود را یک‌بار با اسکریپت Playwright مستقیم (goto→fill→fill→click→psql OTP از DB→type→click submit) انجام بده و فقط storageState را نگه دار؛ بقیه‌ی فلو با `flow-check.mjs --flows` و `storageState.load` تمام سبز شد. (سقف ۵ OTP/ساعت هم بود، رفع شد — `lib/console/auth/otp.ts`.)
- ۱۴۰۵/۰۸/۰۶: `/login` فرم `input[name=mobile]` + `input[name=password]` + `signIn('password',{redirect:false})`؛ موفق ⇒ `/dashboard`. OWNER=۰۹۱۲۰۰۰۰۰۰۱، MEMBER=۰۹۱۲۰۰۹۰۰۰۲، رمز هر دو `atlas1234`.
## selector های پایدار

- فرم ورود: `input[name=mobile]`, `input[name=password]`, `button[type=submit]`.
- متن رصدشده روی `/dashboard/chat`: «گفتگوها» (همه)، «سشن‌های کنسول» (فقط OWNER با دستگاه pin‌شده).

## داده‌ی seed

- OWNER=۰۹۱۲۰۰۰۰۰۰۱ / MEMBER=۰۹۱۲۰۰۹۰۰۰۲ / رمز `atlas1234` (`apps/smart-org/lib/ai/__checks__/fixtures.ts`).
- سشن کنسول نمونه برای attach: `TSTW-M1` ردیف `45c440a2`.

## تله‌ها

- ۱۴۰۵/۰۸/۲۱: `pm.json` ی قبلی دو خطا داشت که تا اجرا نشد دیده نشدند: `storageState.load` با `"state/..."` (باید `"../state/..."` باشد، پوشه‌ی state کنار flows نه زیرش) و سلکتور روز مهلت با `[aria-label*=...]` (تقویم فعلی aria-label ندارد؛ روزها `span.sd` ساده‌اند زیر یک div، نه button — با `span.sd:text-is("۲۸")` بزن).
- ۱۴۰۵/۰۸/۲۱: پروژه‌ی تازه‌ساز بی مهلت فوراً «دیرکرد: ۱» در کارت‌های نمای کلی نشان داد (باید ۰ باشد چون مهلتی ندارد) — دیده شد، کد را درست نکردم، کارت جدا لازم دارد.
- ۱۴۰۵/۰۸/۲۰: `flow-check.mjs` `click` ندارد drag؛ تغییر وضعیت کانبان dnd-kit (`[data-slot=kanban-item-handle]`) فقط با `page.mouse.move/down/up` مستقیم قابل تست است، نه با runner.
- ۱۴۰۵/۰۸/۲۰: دکمه‌های Sheet/Dialog را با `role=button` انتخاب کن نه `text=` ساده (در فرم پروژه/تسک تطبیق اشتباه/بی‌اثر می‌داد)؛ بعد از بستن یک Sheet قبل از کلیک بعدی یک `goto` تازه بزن، overlay animation تا ۴۰۰ms کلیک را می‌بلعد.
- ۱۴۰۵/۰۸/۱۴: «گفتگوی تازه» ابتدا دیالوگ انتخاب ایستگاه باز می‌کند (`text=ایستگاه zeynali` را بزن)؛ بی این کلیک، fill/Enter روی textarea پیام را در همان گفتگوی قبلاً باز شده می‌نویسد نه گفتگوی تازه.
- ۱۴۰۵/۰۸/۱۴: رمز تصادفی دموِ OWNER را فقط با اسکریپت یک‌بارمصرف بیرون از ریپو (env var، نه فایل) به کار ببر؛ فقط storageState (کوکی، بی رمز) را در `docs/smart-org/testing/state/` ذخیره کن.
- نکات قدیمی‌تر (composer/ارسال، login HMR، xpath ریل، رقم فارسی جدول، console redirect، Origin کنسول، enroll/OTP، sha-gate بی‌pid، کوکی‌های منقضی) ⇒ `BROWSER_NOTES-archive.md`.

## هشدار نادرست

- نکات قدیمی‌تر (favicon.ico ۴۰۴) ⇒ `BROWSER_NOTES-archive.md`.

## فایل‌های flows

- `docs/smart-org/testing/flows/wave-17-18.json` — ورود OWNER/MEMBER + ریل گفتگو (قبل از pin دستگاه).
- `docs/smart-org/testing/flows/wave-17-18b.json` — ریل OWNER بعد از pin دستگاه (storageState بارگذاری‌شده با کوکی‌های `console_device`/`console_unlock`).
- `docs/smart-org/testing/flows/demo-readiness.json` — OWNER دمو (storageState `state/demo-owner.json`): پیشخوان/کاربران/org-chart/کنسول قفل. ویوپورت و چک «نباید-باشد» از این مسیر ممکن نیست (پایین).
- `docs/smart-org/testing/flows/pm.json` — موج مدیریت پروژه (SMO-M42 کارت ۱۰) روی پنل 3119؛ ساخت پروژه+۲ تسک (با/بی مهلت)+واگذاری، با `storageState.load` ← `../state/pm-owner.json` (کد را جدا با اسکریپت OTP بساز، بالا؛ فایل state گیت‌ایگنور است، باید هر بار تازه ساخته شود).

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- ۱۴۰۵/۰۸/۲۱ (دوباره‌سنجی بعد از کارت ۹، HEAD تا `a6725db1`): gate سبز. دستی (Playwright مستقیم، نه runner) کل جریان تأیید شد: پروژه → تسک با ۳ فیلد (عدد/مهلت/خروجی، غیر-پیش‌نویس) + تسک بی‌مهلت (پیش‌نویس) → واگذاری به خودم (ToDo+Notification در DB هر دو تأیید شد، bell گاهی با تأخیر وب‌هوک آپدیت می‌شود) → ثبت ۲ ساعت → نمای‌کلی (ساعت من=۲، تسک باز=۲). `flow-check.mjs --flows pm.json` خودش به‌خاطر بار شدید میزبان (load ~۷-۹، swap پر) چند بار timeout/crash داد — بعد از رفع دو باگ مسیر/سلکتور بالا یک اجرا تا قدم «ساخت پروژه» سبز شد بعد به دلیل بار میزبان قطع شد؛ سبز کامل runner را نسنجیدم، جریان واقعی را با اسکریپت مستقیم بله. داده‌ی آزمون (پروژه/۲تسک/Timesheet بعد از cancel/Notification) پاک شد؛ ToDo یتیم با کلید provisioner قابل حذف نبود (مجوز ناکافی) — بی‌ضرر روی dev.
- قدیمی‌تر یا مساوی ۱۴۰۵/۰۸/۱۲ (SMO-M25, تست پایانی ۰۸/۰۹) ⇒ `BROWSER_NOTES-archive.md`.
- ۱۴۰۵/۰۸/۲۰ (اجرای چهارم، گیت را مدیر با root سنجید: ۳۷f3e8b5، شامل f5223594) — SMO-M42 کارت ۱۰: `flow-check.mjs --flows pm.json` (بی `--port/--expect`) سبز: ساخت پروژه، تسک با مهلت/عدد هدف/خروجی (غیر-پیش‌نویس) + تسک بی مهلت (پیش‌نویس)، واگذاری (ToDo+Notification با لینک `/dashboard/projects/<id>/tasks` در DB تأیید شد). کانبان drag و ثبت ساعت جدا با Playwright مستقیم تأیید شد (runner drag ندارد، بالا). همه‌ی داده‌ی آزمون (۲ پروژه، ۸ تسک، ۱ Timesheet، ۳ ToDo، Notification/OTP) پاک شد.
- ۱۴۰۵/۰۸/۲۰ اجراهای اول تا سوم (نسنجیده) و ۱۴۰۵/۰۸/۱۴ (SMO-M26/M27) و قدیمی‌تر ⇒ `BROWSER_NOTES-archive.md`.
