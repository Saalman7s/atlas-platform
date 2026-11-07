---
عنوان: پرامپت deploy + تست production اعتبار — برای یک سشن روی کاربر saeed
از: ETB-M8 (tech01)، ۱۴۰۵/۰۸/۰۹ · مبنا: شاخه‌ی `etebar/etb-m7` روی `shared` (و PR به `main`)
تأیید: سعید — «همه کارها را بکنیم و تست کنیم روی dev و یکباره deploy بشه»
---

> این فایل را ۰۴ عیناً (بخش «پرامپت» پایین) به یک سشن Claude روی کاربر **saeed** می‌دهد —
> tech01 کلید SSH ی سرور تعاونی را ندارد. هیچ رمز/OTP/داده‌ی شخصی در این فایل نیست و نباید باشد.

## پرامپت

تو اپراتور deploy ی اپ اعتبار (etebar) روی سرور تعاونی گاز (`tavonigas`) هستی. فارسی گزارش بده.
مرجع فنی کامل: `docs/etebar/tasks/landing/HANDOFF.md` (مسیر ssh/`tavonigas-remote`، `/opt/atlas-stack`،
سرویس `etebar` ⇒ `image: atlas/etebar:local`، پورت `127.0.0.1:3012`) و `docs/etebar/E2E_1405-07.md`
بخش «چک‌لیست deploy فاز B». تغییرات این deploy: `docs/etebar/deployment/CHECKLIST.md` (env و migrationها)
و `docs/etebar/HANDOFF_ETB-M8.md`.

**مبنا:** `git fetch shared && git switch --detach shared/etebar/etb-m7` (در یک worktree تازه، نه checkout خودت).
اگر PR آن به `main` ادغام شده بود، از `main` همان sha بساز.

**مراحل — به ترتیب؛ هر مرحله که شکست خورد بایست و گزارش بده:**

1. **سنجش پیش از کار:** sha ی ایمیج فعلی production (`docker image inspect atlas/etebar:local` روی سرور)
   و `select migration_name from _prisma_migrations order by finished_at desc limit 5` روی `etebar_db` production.
   انتظار: سه migration تازه هنوز اعمال نشده‌اند — `20261021000000_add_missing_employment_enum_values`،
   `20261030120000_add_registration_approval`، `20261030140000_add_profile_confirmation` (همه افزایشی، `IF NOT EXISTS`، بی DROP).
2. **build روی dev:** `scripts/deploy/turbo-build.sh etebar` ⇒ `atlas/etebar:local`.
3. **بکاپ روی سرور:** `pg_dump -Fc` ی `etebar_db` به `backup/etebar_db-<تاریخ>.dump` (اندازه‌اش را گزارش کن) ·
   `docker tag atlas/etebar:local atlas/etebar:rollback-<تاریخ>` · کپی `/opt/atlas-stack/{docker-compose*.yml,.env}` به `backup/`.
4. **انتقال:** `docker save atlas/etebar:local | gzip | ssh tavonigas-remote 'gunzip | docker load'`.
5. **env:** اگر سعید شناسه‌ی قالب‌های پیامک را داده، در `.env` production بگذار؛ وگرنه خالی بمانند (فقط یک خط لاگ، بی خطا):
   `ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID` · `ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID` ·
   `ETEBAR_SMS_REGISTRATION_REJECTED_TEMPLATE_ID` · `ETEBAR_SMS_REGISTRATION_APPROVED_TEMPLATE_ID`.
6. **up:** `cd /opt/atlas-stack && sudo docker compose up -d --no-build --force-recreate etebar` (فقط همین سرویس، بی `--remove-orphans`).
   StartedAt بقیه‌ی کانتینرها را قبل/بعد مقایسه کن (نباید عوض شوند). لاگ entrypoint: سه migration `applied` و `healthy`.
7. **دود:** روی سرور `curl -H 'Host: tavonigas.ir' http://127.0.0.1:3012/` = 200 و `/login` = 200 ·
   `/dashboard/my-shares` بی کوکی ⇒ ریدایرکت به `/login` · callback زیبال بی کوکی ⇒ 307 (نه 401) ·
   `SystemSetting` ی `creditModule.enabled` پس از اولین باز شدن تنظیمات = `false` (سامانه‌ی اعتبار «به‌زودی»).
8. **تست عضو واقعی — با حساب مدیرعامل** (تأیید سعید: «مدیرعامل اکی هست و پیامک هم بهش بره مشکلی نداره، خودت از دیتابیس بخون»):
   - **پیش از تست، بکاپ ردیف‌ها:** ردیف‌های `Personnel`/`User`/`Share` ی همان فرد را به یک فایل روی سرور (`backup/`) export کن.
     شناسه‌ی فرد را از ۰۴ بگیر؛ در گزارش و لاگ فقط شناسه‌ی رکورد بیاید، نه کد ملی/موبایل/نام.
   - جریان: ثبت‌نام سه‌فیلدی (کد ملی + تاریخ تولد + موبایل) — **هر ثبت‌نام = یک استعلام واقعی زحل** (یک بار بس است) ⇒
     OTP را از جدول OTP ی production بخوان ⇒ رمز ⇒ ورود رمز-اول ⇒ لندینگ (نام + وضعیت سهام، دکمه‌ی سوم «سامانه اعتبار — به‌زودی») ⇒
     «سهام من» ⇒ «تکمیل اطلاعات/خرید سهم» ⇒ مرحله‌ی تأیید (خلاصه + تیک + اخطار) ⇒ **تا رسیدن به درگاه زیبال؛ پرداخت نکن.**
   - **بازگردانی پس از تست:** ردیف‌های `Personnel`/`User`/`Share` را به بکاپ برگردان و ردیف‌های تازه‌ی
     `OTP`/`IdentityCheck`/`SharePurchase` ی این تست را حذف کن. یک diff ی پس‌از-بازگردانی با بکاپ بگیر و در گزارش بنویس (باید خالی باشد).
9. **برگشت در صورت شکست:** `docker tag atlas/etebar:rollback-<تاریخ> atlas/etebar:local` + همان `up` ی مرحله‌ی ۶.
   migrationها افزایشی‌اند ⇒ برگشت DB لازم نیست (ستون‌های تازه برای ایمیج قدیم بی‌اثرند).

**گزارش:** هر مرحله با عدد سنجیده (sha ایمیج قبل/بعد، اندازه‌ی dump، کد HTTPها، نتیجه‌ی diff بازگردانی) در
`docs/etebar/DEPLOY_RESULT_<تاریخ>.md` روی یک شاخه‌ی خودت و push به `shared` (نه `main`). داده‌ی شخصی هرگز در گیت/لاگ.

## پیش از دادن پرامپت (کار ۰۴/سعید)
- ادغام PR ی `etebar/etb-m7` (لینک در `HANDOFF_ETB-M8.md`).
- شناسه‌ی چهار قالب پیامک (اختیاری — خالی هم deploy می‌شود).
- شناسه‌ی رکورد مدیرعامل برای مرحله‌ی ۸.
