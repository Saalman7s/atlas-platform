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
- ۱۴۰۵/۰۸/۱۲: ریل `/dashboard/chat` دیگر عنوان «سشن‌های کنسول» تنها ندارد — عنوان ترکیبی «گفتگوها و سشن‌ها» است؛ بخش دوم حالا برای هر عضوی با `linuxUser` در دامنه هم رندر می‌شود (نه فقط OWNER)، نه فقط با متنِ قبلی بسنج.
- ۱۴۰۵/۰۸/۱۲: کلیک روی دکمه‌ی «ارسال»/«گفتگوی تازه» در حالت dev گاهی با `<nextjs-portal>` (overlay توسعه‌ی Next) قفل می‌شود — «element intercepts pointer events»؛ با Playwright خام `{force:true}` رد می‌شود ولی `flow-check.mjs` گزینه‌ی force ندارد، پس آن کلیک‌ها آن‌جا تایم‌اوت می‌خورند هرچند با اسکریپت مستقیم کار می‌کنند.
- ۱۴۰۵/۰۸/۱۲: ساختن fixture user با `docker exec atlas-postgres-dev psql` محلی (نه ssh/pct) کار می‌کند — `saeed` عضو گروه `docker` است و پروسه همین‌جا سرو می‌شود؛ پاک‌سازی‌اش اما به `ConsoleAuditLog` می‌خورَد (append-only با trigger) ⇒ ردیف User را نمی‌شود DELETE کرد اگر برایش audit log ثبت شده — فقط `isActive=false` + برچسب RETIRED.
- ۱۴۰۵/۰۸/۲۸: در 1280px/360px، `textarea`/دکمه‌ی «ارسال» واقعی گفتگو با `getByText('ارسال')` چندتایی می‌خورَد چون یک پنل مخفی ادمین (فهرست کل سشن‌های claude agents، با دکمه‌های توقف/جانشین/بیدار کردن/ارسال پیام) همیشه در DOM همان صفحه هست؛ باید با `xpath=//textarea/ancestor::div[1]` اسکوپ کرد.
- ۱۴۰۵/۰۸/۱۳: کلیک مستقیم (حتی `{force:true}`) روی دکمه‌ی «ارسال» composer اثر نمی‌کند؛ فقط `Enter` در خودِ textarea واقعاً پیام را می‌فرستد.
- ۱۴۰۵/۰۸/۱۳: `/dashboard/console` با دستگاه pin‌شده از قصد به `/dashboard/chat` redirect می‌شود (مستند در `console-workspace.tsx`: «گیت باز ⇒ redirect»)؛ منوی واقعی: پیشخوان=`/dashboard/overview`، کاربران=`/dashboard/users` (نه `/dashboard/employees`). `/dashboard` خودش به آخرین گفتگو redirect می‌کند، صفحه‌ی مستقل نیست.
- نکات قدیمی‌تر (Origin کنسول، enroll/OTP، sha-gate بی‌pid، کوکی‌های منقضی) ⇒ `BROWSER_NOTES-archive.md`.

## هشدار نادرست

- ۱۴۰۵/۰۸/۰۶: `expectNoConsoleErrors` روی `/dashboard/chat` fail می‌شود چون `favicon.ico` ۴۰۴ می‌دهد — بی‌ربط به کد اپ، نادیده بگیر.

## فایل‌های flows

- `docs/smart-org/testing/flows/wave-17-18.json` — ورود OWNER/MEMBER + ریل گفتگو (قبل از pin دستگاه).
- `docs/smart-org/testing/flows/wave-17-18b.json` — ریل OWNER بعد از pin دستگاه (storageState بارگذاری‌شده با کوکی‌های `console_device`/`console_unlock`).
- `docs/smart-org/testing/flows/demo-readiness.json` — OWNER دمو (storageState `state/demo-owner.json`): پیشخوان/کاربران/org-chart/کنسول قفل. ویوپورت و چک «نباید-باشد» از این مسیر ممکن نیست (پایین).

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- قدیمی‌تر از ۱۴۰۵/۰۸/۱۲ (SMO-M25, تست پایانی ۰۸/۰۹) ⇒ `BROWSER_NOTES-archive.md`.
- ۱۴۰۵/۰۸/۱۴ — SMO-M26/M27 آمادگی دمو روی 3019 (HEAD `7fcfefb3`؛ gate با `--port/--expect` باز هم exit۳ بی‌pid برای `saeed`، تله‌ی تکراری بالا — نسنجیده با runner، تطبیق HEAD را مدیر گفته بود): لندینگ ۱۲۸۰/۳۶۰ 🟢 (لوگو هدر/فوتر هست، mockup زیر hero هست، بی overflow، بی خطای کنسول)؛ تنها favicon.ico هنوز ۴۰۴ (هشدار نادرست شناخته‌شده). پیشخوان/کاربران(۱۲ ساختگی NLF/01..12)/org-chart(۱۰ واحد، مسئول هرکدام اول) 🟢، بی هیچ نام/موبایل/مسیر واقعی. چت seed شش‌تایی + «مدیر حقوقی و قرارداد» با `h4` مرتب (ماده ۱..۸) رندر شد، بی `##` خام. چت زنده‌ی ایستگاه zeynali پاسخ واقعی داد (بی خطای سقف)؛ بایگانی خودکار نشد — هیچ دکمه‌ی «بایگانی»/کِباب در UI رسمی چت پیدا نشد (فقط «نمایش و گروه‌بندی» که با state ناپایدار باز می‌شد)، گفتگوی تست دستی پاک نشد — نیاز به پاک‌سازی دستی پیش از پرزنت. کنسول بی دستگاه pin‌شده درست مسدود ماند.
