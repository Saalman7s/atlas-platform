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

- ۱۴۰۵/۰۸/۱۳: دکمه‌ی «ارسال» واقعی را force-click هم گاهی واقعاً کلیک نمی‌کند (DOM تغییر می‌کند ولی چیزی ارسال نمی‌شود)؛ `textarea.press('Enter')` بعد از fill قابل‌اعتمادتر است.
- ۱۴۰۵/۰۸/۱۳: کلیک دستی MCP روی فرم ورود گاهی بی‌خطا به `/login?mobile=…` برمی‌گردد (ظاهراً سشن/HMR کهنه)؛ `flow-check.mjs` با همان سلکتورها موفق بود — برای ورود همیشه از runner استفاده کن.
- ۱۴۰۵/۰۸/۱۲: ریل `/dashboard/chat` دیگر عنوان «سشن‌های کنسول» تنها ندارد — عنوان ترکیبی «گفتگوها و سشن‌ها» است؛ بخش دوم حالا برای هر عضوی با `linuxUser` در دامنه هم رندر می‌شود (نه فقط OWNER)، نه فقط با متنِ قبلی بسنج.
- ۱۴۰۵/۰۸/۱۲: کلیک روی دکمه‌ی «ارسال»/«گفتگوی تازه» در حالت dev گاهی با `<nextjs-portal>` (overlay توسعه‌ی Next) قفل می‌شود — «element intercepts pointer events»؛ با Playwright خام `{force:true}` رد می‌شود ولی `flow-check.mjs` گزینه‌ی force ندارد، پس آن کلیک‌ها آن‌جا تایم‌اوت می‌خورند هرچند با اسکریپت مستقیم کار می‌کنند.
- ۱۴۰۵/۰۸/۱۲: ساختن fixture user با `docker exec atlas-postgres-dev psql` محلی (نه ssh/pct) کار می‌کند — `saeed` عضو گروه `docker` است و پروسه همین‌جا سرو می‌شود؛ پاک‌سازی‌اش اما به `ConsoleAuditLog` می‌خورَد (append-only با trigger) ⇒ ردیف User را نمی‌شود DELETE کرد اگر برایش audit log ثبت شده — فقط `isActive=false` + برچسب RETIRED.
- ۱۴۰۵/۰۸/۱۲: sha gate (`ss -ltnpH`) روی `saeed` (uid 1000) بی‌pid است چون پروسه‌ی ۳۰۱۹ مال `svc-smart-org` است و `saeed` نه sudo NOPASSWD دارد نه دسترسی `/proc/<pid>/cwd` به کاربر دیگر — تله‌ی ۰۸/۲۸ تکرار شد، این‌بار با exit ۳ قطعی (نه فقط «نسنجیده»)؛ راه‌حل زیرساختی لازم است (گروه/sudoers)، نه کد اپ.
- ۱۴۰۵/۰۸/۱۲: مدیر با root گیت را خودش سنجید (tester نمی‌تواند): pid ۲۴۷۵۷۸۱، کاربر `svc-smart-org`، cwd `/srv/smart-org/atlas-platform/apps/smart-org`، HEAD `cd36dad6`، درخت تمیز، شروع ۱۸:۰۳:۵۹ (بعد از آخرین تغییر env) — برای این موج tester فقط `flow-check.mjs --flows <file>` بی `--port/--expect` را زد.
- ۱۴۰۵/۰۸/۲۸: `console_unlock` کوکی ی storageState بعد چند روز منقضی می‌شود؛ هر فعل نوشتنی (ارسال پیام، wake) دیالوگ «باز کردن کنسول» را دوباره باز می‌کند؛ درخواست مکرر OTP با پیام قرمز «تعداد درخواست‌های کد... بیش از حد مجاز» rate-limit می‌شود — چند دقیقه صبر کن.
- ۱۴۰۵/۰۸/۲۸: دکمه‌ی واقعی «جداکردن» ی سر-هدر گفتگو خودش کاری نمی‌کند؛ کلیکش دیالوگ «انتخاب سشن کنسول» را باز می‌کند که آن تو یک دکمه‌ی قرمز «جداکردن» کنار سشن متصل هست — همان را بزن.
- ۱۴۰۵/۰۸/۲۸: در 1280px/360px، `textarea`/دکمه‌ی «ارسال» واقعی گفتگو با `getByText('ارسال')` چندتایی می‌خورَد چون یک پنل مخفی ادمین (فهرست کل سشن‌های claude agents، با دکمه‌های توقف/جانشین/بیدار کردن/ارسال پیام) همیشه در DOM همان صفحه هست؛ باید با `xpath=//textarea/ancestor::div[1]` اسکوپ کرد.
- ۱۴۰۵/۰۸/۱۳: کلیک مستقیم (حتی `{force:true}`) روی دکمه‌ی «ارسال» composer اثر نمی‌کند؛ فقط `Enter` در خودِ textarea واقعاً پیام را می‌فرستد.
- ۱۴۰۵/۰۸/۱۳: `/dashboard/console` با دستگاه pin‌شده از قصد به `/dashboard/chat` redirect می‌شود (مستند در `console-workspace.tsx`: «گیت باز ⇒ redirect»)؛ منوی واقعی: پیشخوان=`/dashboard/overview`، کاربران=`/dashboard/users` (نه `/dashboard/employees`). `/dashboard` خودش به آخرین گفتگو redirect می‌کند، صفحه‌ی مستقل نیست.
- سه نکته‌ی قدیمی‌تر (Origin کنسول، enroll/OTP، سقف اسکرین‌شات) ⇒ `BROWSER_NOTES-archive.md`.

## هشدار نادرست

- ۱۴۰۵/۰۸/۰۶: `expectNoConsoleErrors` روی `/dashboard/chat` fail می‌شود چون `favicon.ico` ۴۰۴ می‌دهد — بی‌ربط به کد اپ، نادیده بگیر.

## فایل‌های flows

- `docs/smart-org/testing/flows/wave-17-18.json` — ورود OWNER/MEMBER + ریل گفتگو (قبل از pin دستگاه).
- `docs/smart-org/testing/flows/wave-17-18b.json` — ریل OWNER بعد از pin دستگاه (storageState بارگذاری‌شده با کوکی‌های `console_device`/`console_unlock`).

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
<!-- قدیمی‌تر از ۱۴۰۵/۰۸/۰۹ ⇒ BROWSER_NOTES-archive.md -->
- ۱۴۰۵/۰۸/۱۳ — PERUSER ۳-۷ تکمیل شد (رمز موقت tech01 از مدیر رسید): بند۱/۲/۳/۴ هر چهار سبز — جزئیات در گزارش. نکته‌ی فنی: کوکی `console_device` کهنه‌ی سشن مرورگر مشترک باعث ۴۰۴ کاذب در unlock شد؛ `clearCookies({name:'console_device'})` رفعش کرد.
- ۱۴۰۵/۰۸/۱۳ — SMO-M26 آماده‌سازی دمو روی 3019 (HEAD `cd36dad6`، گیت نزده طبق دستور): جدول کامل در گزارش مدیر؛ خلاصه: ورود/منو/موبایل-تبلت/MEMBER-scope/کنترل دسترسی سبز؛ ارسال پیام چت در هر سه ایستگاه امتحان‌شده (tech01×۲, saeed×۱) با «سرویس مدل پاسخ درستی نداد» شکست خورد (قرمز، نیاز به بررسی انسانی)؛ ریل «گفتگوها و سشن‌ها» per-tenant درست است (`instances` فقط ۳ ایستگاه گرانت‌شده‌ی همین workspace) ولی محتوایش کار واقعی داخلی تیم است، نه دمو-مناسب. گفتگوهای تستی پاک شدند.
- ۱۴۰۵/۰۸/۱۲ — موج SMO-M25 (per-user chat/console) روی 3019، HEAD `cd36dad6` (gate را مدیر با root سنجید، tester نتوانست — بالا): بند۳ sec01-scope ok (`instances:["sec01"]` تنها، نشتی صفر)؛ بند۵ saeed-all-instances ok (`instances:["saeed","tech01","sec01"]`)؛ بند۴ attach cross-instance ok (۴۰۴ «یافت نشد»)؛ بند۱/۲ (فهرست ایستگاه چت sec01/tech01 تنها همان ایستگاه) ok از API+picker UI، اما رفت‌وبرگشت پیام واقعی pwd confirm نشد (نسنجیده — پایین). fixture/ConsoleDevice/گفتگوی تست همه پاک شدند؛ فقط ردیف User ی فیکسچر tech01 ماند (isActive=false, بالا).
- ۱۴۰۵/۰۸/۰۹ — تست پایانی پاکت روی 3019: جزئیات در آرشیو.
