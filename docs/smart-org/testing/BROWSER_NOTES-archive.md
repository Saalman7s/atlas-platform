# آرشیو دفترچهٔ تست مرورگری — smart-org

محتوای عیناً منتقل‌شده از `BROWSER_NOTES.md` وقتی آن فایل از ۸KB رد شد.

## سابقه‌ی موج‌ها (قدیمی)

- ۱۴۰۵/۰۸/۰۹ — تست پایانی پاکت روی 3019: جزئیات در آرشیو.
- ۱۴۰۵/۰۸/۱۲ — موج SMO-M25 (per-user chat/console) روی 3019، HEAD `cd36dad6` (gate را مدیر با root سنجید، tester نتوانست): بند۳ sec01-scope ok (`instances:["sec01"]` تنها، نشتی صفر)؛ بند۵ saeed-all-instances ok؛ بند۴ attach cross-instance ok (۴۰۴ «یافت نشد»)؛ بند۱/۲ ok از API+picker UI، اما رفت‌وبرگشت پیام واقعی pwd confirm نشد. fixture/ConsoleDevice/گفتگوی تست همه پاک شدند؛ فقط ردیف User فیکسچر tech01 ماند (isActive=false).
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

## تله‌ها (منتقل‌شده ۱۴۰۵/۰۸/۱۴)

- ۱۴۰۵/۰۸/۱۲: sha gate (`ss -ltnpH`) روی `saeed` (uid 1000) بی‌pid است چون پروسه‌ی ۳۰۱۹ مال `svc-smart-org` است و `saeed` نه sudo NOPASSWD دارد نه دسترسی `/proc/<pid>/cwd` به کاربر دیگر — تله‌ی ۰۸/۲۸ تکرار شد، این‌بار با exit ۳ قطعی (نه فقط «نسنجیده»)؛ راه‌حل زیرساختی لازم است (گروه/sudoers)، نه کد اپ.
- ۱۴۰۵/۰۸/۱۲: مدیر با root گیت را خودش سنجید (tester نمی‌تواند): pid ۲۴۷۵۷۸۱، کاربر `svc-smart-org`، cwd `/srv/smart-org/atlas-platform/apps/smart-org`، HEAD `cd36dad6`، درخت تمیز، شروع ۱۸:۰۳:۵۹ (بعد از آخرین تغییر env) — برای این موج tester فقط `flow-check.mjs --flows <file>` بی `--port/--expect` را زد.
- ۱۴۰۵/۰۸/۲۸: `console_unlock` کوکی ی storageState بعد چند روز منقضی می‌شود؛ هر فعل نوشتنی (ارسال پیام، wake) دیالوگ «باز کردن کنسول» را دوباره باز می‌کند؛ درخواست مکرر OTP با پیام قرمز «تعداد درخواست‌های کد... بیش از حد مجاز» rate-limit می‌شود — چند دقیقه صبر کن.
- ۱۴۰۵/۰۸/۲۸: دکمه‌ی واقعی «جداکردن» ی سر-هدر گفتگو خودش کاری نمی‌کند؛ کلیکش دیالوگ «انتخاب سشن کنسول» را باز می‌کند که آن تو یک دکمه‌ی قرمز «جداکردن» کنار سشن متصل هست — همان را بزن.

## سابقه‌ی موج‌ها (منتقل‌شده ۱۴۰۵/۰۸/۱۴)

- ۱۴۰۵/۰۸/۱۳ — PERUSER ۳-۷ تکمیل شد (رمز موقت tech01 از مدیر رسید): بند۱/۲/۳/۴ هر چهار سبز — جزئیات در گزارش. نکته‌ی فنی: کوکی `console_device` کهنه‌ی سشن مرورگر مشترک باعث ۴۰۴ کاذب در unlock شد؛ `clearCookies({name:'console_device'})` رفعش کرد.
- ۱۴۰۵/۰۸/۱۳ — SMO-M26 آماده‌سازی دمو روی 3019 (HEAD `cd36dad6`، گیت نزده طبق دستور): جدول کامل در گزارش مدیر؛ خلاصه: ورود/منو/موبایل-تبلت/MEMBER-scope/کنترل دسترسی سبز؛ ارسال پیام چت در هر سه ایستگاه امتحان‌شده (tech01×۲, saeed×۱) با «سرویس مدل پاسخ درستی نداد» شکست خورد (قرمز، نیاز به بررسی انسانی)؛ ریل «گفتگوها و سشن‌ها» per-tenant درست است (`instances` فقط ۳ ایستگاه گرانت‌شده‌ی همین workspace) ولی محتوایش کار واقعی داخلی تیم است، نه دمو-مناسب. گفتگوهای تستی پاک شدند.
- ۱۴۰۵/۰۸/۱۲: ریل `/dashboard/chat` دیگر عنوان «سشن‌های کنسول» تنها ندارد — عنوان ترکیبی «گفتگوها و سشن‌ها» است؛ بخش دوم حالا برای هر عضوی با `linuxUser` در دامنه هم رندر می‌شود (نه فقط OWNER)، نه فقط با متنِ قبلی بسنج.
- ۱۴۰۵/۰۸/۱۲: کلیک روی دکمه‌ی «ارسال»/«گفتگوی تازه» در حالت dev گاهی با `<nextjs-portal>` (overlay توسعه‌ی Next) قفل می‌شود — «element intercepts pointer events»؛ با Playwright خام `{force:true}` رد می‌شود ولی `flow-check.mjs` گزینه‌ی force ندارد، پس آن کلیک‌ها آن‌جا تایم‌اوت می‌خورند هرچند با اسکریپت مستقیم کار می‌کنند.
- ۱۴۰۵/۰۸/۱۲: ساختن fixture user با `docker exec atlas-postgres-dev psql` محلی (نه ssh/pct) کار می‌کند — `saeed` عضو گروه `docker` است و پروسه همین‌جا سرو می‌شود؛ پاک‌سازی‌اش اما به `ConsoleAuditLog` می‌خورَد (append-only با trigger) ⇒ ردیف User را نمی‌شود DELETE کرد اگر برایش audit log ثبت شده — فقط `isActive=false` + برچسب RETIRED.
