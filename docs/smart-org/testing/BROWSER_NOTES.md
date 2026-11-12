---
app: smart-org
owner role: impl-tester
dev url/port: http://localhost:3019
updated: ۱۴۰۵/۰۸/۲۲
---

# دفترچهٔ تست مرورگری — smart-org

هر نکته حداکثر دو سطر، تاریخ‌دار، تازه‌ترین بالای همان بخش. لاگ خام اینجا کپی نشود.
وقتی این فایل از ۸KB رد شد، قدیمی‌ترین بخش را عیناً به `BROWSER_NOTES-archive.md`
منتقل کن و یک سطر اشاره‌گر جایش بگذار.

## ورود در dev

- ۱۴۰۵/۰۸/۲۲ (کارت ۲۰ فاز۲، بعد از commit `c573b852`): فیکسچر رسمی MEMBER+pmManager اضافه شد — موبایل `09120000002`/رمز `atlas1234` («منشی آزمایشی»، `DEV_LOGIN.md`). sec01 دستی قدیمی (`09055911629`) رمزش هنوز نامعلوم است، همین فیکسچر تازه را به‌جایش استفاده کن.
- ۱۴۰۵/۰۸/۲۲: ورود با اسکریپت Playwright مستقیم (OTP از DB)؛ بعد از «ادامه» باید `page.locator('input').first()` را پر کرد نه همه‌ی input ها (فرم مرحله‌ی کد فقط یک ورودی دارد).
- ۱۴۰۵/۰۸/۲۱ (کارت ۸الف/۱۲/۱۳/۸ب): ورود حالا واقعاً سه‌مرحله‌ای است: موبایل+رمز ⇒ `getByLabel('موبایل')`/`getByLabel('رمز عبور')`/`getByRole('button',{name:'ادامه'})` (نه `input[name=...]`، گاهی زیر بار میزبان کند/ناموفق) ⇒ صفحه‌ی کد با متن «کد با پیامک فرستاده شد» (via=SMS، نه بله/روبیکا، با وجود env واقعی سفیر/روبیکا) ⇒ ورود موفق به `/dashboard/overview`.
- ۱۴۰۵/۰۸/۲۰: چون challenge ی OTP فقط state کلاینت است (نه کوکی)، `flow-check.mjs` نمی‌تواند کد را وسط یک فلو از DB بخواند — ورود را یک‌بار با اسکریپت Playwright مستقیم (goto→fill→fill→click→psql OTP از DB→type→click submit) انجام بده و فقط storageState را نگه دار؛ بقیه‌ی فلو با `flow-check.mjs --flows` و `storageState.load` تمام سبز شد. (سقف ۵ OTP/ساعت هم بود، رفع شد — `lib/console/auth/otp.ts`.)
- نکته‌ی قدیمی‌تر (فرم تک‌مرحله‌ای `/login` پیش از OTP) ⇒ `BROWSER_NOTES-archive.md`.
## selector های پایدار

- ۱۴۰۵/۰۸/۲۲: ستون آیکون (راست، RTL) ترتیب aria-label ثابت: سازمان‌هوشمند، پیشخوان، **پروژه‌ها**، اسناد(به‌زودی)، **مدیرها**(=چت)، زمان‌بندی(به‌زودی)، تقویم(به‌زودی) — کارت ۲۰ «پروژه‌ها ۲ام، چت ۴م» را تأیید کرد.
- ۱۴۰۵/۰۸/۲۲: صفحه‌ی کاربران ویرایش ندارد روی خود ردیف؛ دکمه‌ی کباب (سه‌نقطه) آخر ردیف ⇒ منو «ویرایش اطلاعات» ⇒ دیالوگ چک‌باکس «مدیریت پروژه‌ها (ساخت پروژه، تسک و واگذاری)» = همان pmManager.
- ۱۴۰۵/۰۸/۲۲: کمبوباکس‌های AsyncCombobox (مشتری/مسئول/نوع فعالیت/پروژه) با `click` روی `button[role=combobox]` باز، `keyboard.type` یک حرف lookup (۲۰۰) را صدا می‌زند، گزینه با `[role=option]`؛ چند combobox در یک دیالوگ ⇒ با `.nth(i)` دقیق.
- فرم ورود: `input[name=mobile]`, `input[name=password]`, `button[type=submit]`.
- متن رصدشده روی `/dashboard/chat`: «گفتگوها» (همه)، «سشن‌های کنسول» (فقط OWNER با دستگاه pin‌شده).

## داده‌ی seed

- OWNER=۰۹۱۲۰۰۰۰۰۰۱ / MEMBER=۰۹۱۲۰۰۹۰۰۰۲ / رمز `atlas1234` (`apps/smart-org/lib/ai/__checks__/fixtures.ts`).
- سشن کنسول نمونه برای attach: `TSTW-M1` ردیف `45c440a2`.

## تله‌ها

- ۱۴۰۵/۰۸/۲۱: `flow-check.mjs --gate-only` با `saeed` روی ۳۰۱۹ قطعی exit ۳ می‌دهد («could not parse pid») چون پروسه مال `svc-smart-org` است و `/srv/smart-org` بسته‌است؛ gate را یا مدیر/root بزند یا رد شود، و فقط `--flows`+`--base-url` (بی `--port/--expect`) اجرا شود.
- ۱۴۰۵/۰۸/۲۱: پروژه‌ی تازه‌ساز بی مهلت فوراً «دیرکرد: ۱» در کارت‌های نمای کلی نشان داد (باید ۰ باشد چون مهلتی ندارد) — دیده شد، کد را درست نکردم، کارت جدا لازم دارد.
- ۱۴۰۵/۰۸/۲۲: نه پروژه، نه تسک، نه Timesheet یک‌بار ثبت‌شده دکمه‌ی حذف/لغو در UI ندارند (نه برای MEMBER+pmManager نه OWNER) — داده‌ی آزمون PM فعلاً فقط با ابزار ERP/DB قابل پاک‌سازی است، کارت جدا لازم دارد.
- ۱۴۰۵/۰۸/۲۰: `flow-check.mjs` `click` ندارد drag؛ تغییر وضعیت کانبان dnd-kit فقط با `page.mouse.move/down/up` مستقیم قابل تست است، نه با runner.
- نکات قدیمی‌تر‌تر (Sheet/Dialog role=button، گفتگوی تازه/ایستگاه، رمز دمو OWNER) ⇒ `BROWSER_NOTES-archive.md`.
- نکات قدیمی‌تر (composer/ارسال، login HMR، xpath ریل، رقم فارسی جدول، console redirect، Origin کنسول، enroll/OTP، sha-gate بی‌pid، کوکی‌های منقضی) ⇒ `BROWSER_NOTES-archive.md`.

## هشدار نادرست

- نکات قدیمی‌تر (favicon.ico ۴۰۴) ⇒ `BROWSER_NOTES-archive.md`.

## فایل‌های flows

- `docs/smart-org/testing/flows/wave-17-18.json` — ورود OWNER/MEMBER + ریل گفتگو (قبل از pin دستگاه).
- `docs/smart-org/testing/flows/wave-17-18b.json` — ریل OWNER بعد از pin دستگاه (storageState بارگذاری‌شده با کوکی‌های `console_device`/`console_unlock`).
- `docs/smart-org/testing/flows/demo-readiness.json` — OWNER دمو (storageState `state/demo-owner.json`): پیشخوان/کاربران/org-chart/کنسول قفل. ویوپورت و چک «نباید-باشد» از این مسیر ممکن نیست (پایین).
- `docs/smart-org/testing/flows/pm.json` — موج مدیریت پروژه (SMO-M42 کارت ۱۰) روی پنل 3119؛ ساخت پروژه+۲ تسک (با/بی مهلت)+واگذاری، با `storageState.load` ← `../state/pm-owner.json` (کد را جدا با اسکریپت OTP بساز، بالا؛ فایل state گیت‌ایگنور است، باید هر بار تازه ساخته شود).
- `docs/smart-org/testing/flows/wave-phase2-20.json` — کارت ۲۰ فاز۲: Flow B (OWNER، `../state/owner-card20.json`) ویرایش کاربر sec01 ⇒ pmManager تیک‌دار؛ Flow A (MEMBER+pmManager `09120000002`، `../state/sec01-member.json`) فقط دسترسی/ناوبری بدون ساخت داده (ساخت پروژه/تسک/واگذاری/ثبت‌ساعت با اسکریپت مستقیم سبز شد، نه runner — کمبوباکس‌های پویا بالا).

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- ۱۴۰۵/۰۸/۲۲ (کارت ۲۰ فاز۲، commit `c573b852`، گیت exit۳ شناخته‌شده [بالا]): Flow B سبز با `flow-check.mjs` (۸ قدم)؛ Flow A دسترسی/ناوبری سبز با `flow-check.mjs` (۹ قدم) + ساخت پروژه PROJ-0020/تسک TASK-2026-00241/واگذاری/Timesheet TS-2026-00002 با اسکریپت مستقیم تأیید شد؛ هیچ‌کدام UI حذف ندارند، پاک‌سازی نشد (بالا).
- قدیمی‌تر یا مساوی ۱۴۰۵/۰۸/۲۱ (pm.json, SMO-M25/M42, fixes-0821) ⇒ `BROWSER_NOTES-archive.md`.
