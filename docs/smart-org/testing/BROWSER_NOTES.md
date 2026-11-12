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

- ۱۴۰۵/۰۸/۲۲ (کارت ۲۰ فاز۲): منشی sec01 = موبایل `09055911629` (نقش عضو، `pmManager=true`، DB)؛ رمز فیکسچر `atlas1234` کار نمی‌کند («رمز عبور اشتباه است») و رمز واقعی‌اش هیچ‌جای repo نیست — ورود Flow A بسته ماند، کارت جدا لازم دارد رمز را مستند/ریست کند.
- ۱۴۰۵/۰۸/۲۲: ورود با اسکریپت Playwright مستقیم (OTP از DB) برای OWNER باز هم جواب داد؛ بعد از «ادامه» باید `page.locator('input').first()` را پر کرد نه همه‌ی input ها (فرم مرحله‌ی کد فقط یک ورودی دارد).
- ۱۴۰۵/۰۸/۲۱ (کارت ۸الف/۱۲/۱۳/۸ب): ورود حالا واقعاً سه‌مرحله‌ای است: موبایل+رمز ⇒ `getByLabel('موبایل')`/`getByLabel('رمز عبور')`/`getByRole('button',{name:'ادامه'})` (نه `input[name=...]`، گاهی زیر بار میزبان کند/ناموفق) ⇒ صفحه‌ی کد با متن «کد با پیامک فرستاده شد» (via=SMS، نه بله/روبیکا، با وجود env واقعی سفیر/روبیکا) ⇒ ورود موفق به `/dashboard/overview`.
- ۱۴۰۵/۰۸/۲۱: کادر «پیام‌رسان خود را وصل کنید» دو ردیف دارد: «اتصال به بله» و «اتصال به روبیکا» — هر دو **دکمه**اند نه `<a href>`، پس deepLink بی کلیک از DOM خوانده نمی‌شود (کلیک انجام نشد، طبق محدودیت).
- ۱۴۰۵/۰۸/۲۱: پنل 3119 بعد از ری‌استارت و ریست ERPNext dev، سشن/کوکی storageState را باطل می‌کند — قبل از هر اجرا دوباره با اسکریپت OTP لاگین کن (بالا)؛ gate را هم دوباره بسنج چون pid/HEAD با ری‌استارت عوض می‌شود.
- ۱۴۰۵/۰۸/۲۰: چون challenge ی OTP فقط state کلاینت است (نه کوکی)، `flow-check.mjs` نمی‌تواند کد را وسط یک فلو از DB بخواند — ورود را یک‌بار با اسکریپت Playwright مستقیم (goto→fill→fill→click→psql OTP از DB→type→click submit) انجام بده و فقط storageState را نگه دار؛ بقیه‌ی فلو با `flow-check.mjs --flows` و `storageState.load` تمام سبز شد. (سقف ۵ OTP/ساعت هم بود، رفع شد — `lib/console/auth/otp.ts`.)
- نکته‌ی قدیمی‌تر (فرم تک‌مرحله‌ای `/login` پیش از OTP) ⇒ `BROWSER_NOTES-archive.md`.
## selector های پایدار

- ۱۴۰۵/۰۸/۲۲: ستون آیکون (راست، RTL) ترتیب aria-label ثابت: سازمان‌هوشمند، پیشخوان، **پروژه‌ها**، اسناد(به‌زودی)، **مدیرها**(=چت)، زمان‌بندی(به‌زودی)، تقویم(به‌زودی) — کارت ۲۰ «پروژه‌ها ۲ام، چت ۴م» را تأیید کرد.
- ۱۴۰۵/۰۸/۲۲: صفحه‌ی کاربران ویرایش ندارد روی خود ردیف؛ دکمه‌ی کباب (سه‌نقطه) آخر ردیف ⇒ منو «ویرایش اطلاعات» ⇒ دیالوگ چک‌باکس «مدیریت پروژه‌ها (ساخت پروژه، تسک و واگذاری)» = همان pmManager.
- فرم ورود: `input[name=mobile]`, `input[name=password]`, `button[type=submit]`.
- متن رصدشده روی `/dashboard/chat`: «گفتگوها» (همه)، «سشن‌های کنسول» (فقط OWNER با دستگاه pin‌شده).

## داده‌ی seed

- OWNER=۰۹۱۲۰۰۰۰۰۰۱ / MEMBER=۰۹۱۲۰۰۹۰۰۰۲ / رمز `atlas1234` (`apps/smart-org/lib/ai/__checks__/fixtures.ts`).
- سشن کنسول نمونه برای attach: `TSTW-M1` ردیف `45c440a2`.

## تله‌ها

- ۱۴۰۵/۰۸/۲۱: `flow-check.mjs --gate-only` با `saeed` روی ۳۰۱۹ قطعی exit ۳ می‌دهد («could not parse pid») چون پروسه مال `svc-smart-org` است و `/srv/smart-org` بسته‌است؛ gate را یا مدیر/root بزند یا رد شود، و فقط `--flows`+`--base-url` (بی `--port/--expect`) اجرا شود.
- ۱۴۰۵/۰۸/۲۱: پروژه‌ی تازه‌ساز بی مهلت فوراً «دیرکرد: ۱» در کارت‌های نمای کلی نشان داد (باید ۰ باشد چون مهلتی ندارد) — دیده شد، کد را درست نکردم، کارت جدا لازم دارد.
- ۱۴۰۵/۰۸/۲۰: `flow-check.mjs` `click` ندارد drag؛ تغییر وضعیت کانبان dnd-kit (`[data-slot=kanban-item-handle]`) فقط با `page.mouse.move/down/up` مستقیم قابل تست است، نه با runner.
- ۱۴۰۵/۰۸/۲۰: دکمه‌های Sheet/Dialog را با `role=button` انتخاب کن نه `text=` ساده (در فرم پروژه/تسک تطبیق اشتباه/بی‌اثر می‌داد)؛ بعد از بستن یک Sheet قبل از کلیک بعدی یک `goto` تازه بزن، overlay animation تا ۴۰۰ms کلیک را می‌بلعد.
- نکات قدیمی‌تر‌تر (گفتگوی تازه/ایستگاه، رمز دمو OWNER) ⇒ `BROWSER_NOTES-archive.md`.
- نکات قدیمی‌تر (composer/ارسال، login HMR، xpath ریل، رقم فارسی جدول، console redirect، Origin کنسول، enroll/OTP، sha-gate بی‌pid، کوکی‌های منقضی) ⇒ `BROWSER_NOTES-archive.md`.

## هشدار نادرست

- نکات قدیمی‌تر (favicon.ico ۴۰۴) ⇒ `BROWSER_NOTES-archive.md`.

## فایل‌های flows

- `docs/smart-org/testing/flows/wave-17-18.json` — ورود OWNER/MEMBER + ریل گفتگو (قبل از pin دستگاه).
- `docs/smart-org/testing/flows/wave-17-18b.json` — ریل OWNER بعد از pin دستگاه (storageState بارگذاری‌شده با کوکی‌های `console_device`/`console_unlock`).
- `docs/smart-org/testing/flows/demo-readiness.json` — OWNER دمو (storageState `state/demo-owner.json`): پیشخوان/کاربران/org-chart/کنسول قفل. ویوپورت و چک «نباید-باشد» از این مسیر ممکن نیست (پایین).
- `docs/smart-org/testing/flows/pm.json` — موج مدیریت پروژه (SMO-M42 کارت ۱۰) روی پنل 3119؛ ساخت پروژه+۲ تسک (با/بی مهلت)+واگذاری، با `storageState.load` ← `../state/pm-owner.json` (کد را جدا با اسکریپت OTP بساز، بالا؛ فایل state گیت‌ایگنور است، باید هر بار تازه ساخته شود).
- `docs/smart-org/testing/flows/wave-phase2-20.json` — کارت ۲۰ فاز۲ Flow B (OWNER): ویرایش کاربر sec01 ⇒ چک‌باکس pmManager تیک‌دار؛ `../state/owner-card20.json`.

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- ۱۴۰۵/۰۸/۲۱ (fixes-0821، کارت ۸الف/۱۲/۱۳/۸ب، HEAD `6d8575b4`، گیت با `flow-check.mjs` ناممکن بود [بالا]، CORE-M77/root خودش sha را روی 3019 تأیید کرد): ورود کامل (موبایل+رمز ⇒ کد پیامکی از DB ⇒ `/dashboard/overview`) با Playwright مستقیم (نه runner، چون OTP وسط فلو لازم بود) سبز؛ یک درخواست کد از ۲ مجاز مصرف شد.
- قدیمی‌تر یا مساوی ۱۴۰۵/۰۸/۲۱ (pm.json, SMO-M25/M42) ⇒ `BROWSER_NOTES-archive.md`.
