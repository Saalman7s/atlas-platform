# HANDOFF — ETB-M9: deploy فاز B روی سرور تعاونی (۱۴۰۵/۰۸/۰۸)

> نام سشن «ETB-M7» بود؛ ETB-M7/M8 را tech01 در شاخه‌های `shared/etebar/etb-m{6,7}` گرفته ⇒ کد دفتر **ETB-M9**.
> تأیید سعید: ۱۴۰۵/۰۸/۰۸ از راه PMO-M26.

## چه رفت

| | |
|---|---|
| کد | `dd12ce98` = main (`dd26ca2c`) + `shared/etebar/etb-m6@dacae7f7`؛ merge-tree بی conflict. اضافه‌ی main نسبت به `04b816d1` برای etebar بی‌اثر (sidebar پیش‌فرض `lg`، s3 افزایشی، smart-org) |
| ایمیج | `registry.aatilis.ir/atlas/etebar:dd12ce98` (build روی dev با `turbo-build.sh etebar`، ۲:۴۵) ⇒ save\|gzip\|ssh\|load (۱:۳۹) ⇒ تگ `atlas/etebar:local` ⇒ `sudo docker compose up -d --no-build --no-deps --force-recreate etebar` |
| migration | `20261021000000_add_missing_employment_enum_values` **applied** (مقدارها از ۰۷/۲۹ با psql بودند؛ `IF NOT EXISTS` ⇒ بی‌اثر، حالا ثبت شده) |
| سلامت | `healthy`؛ StartedAt بقیه‌ی کانتینرها (bazaar، postgres، redis، minio) دست‌نخورده |
| بکاپ | `/opt/atlas-stack/backup/etebar-deploy-14050808/` — `etebar_db-pre-phaseB-20261030T1751Z.dump` (`-Fc`، ۴۲۱K، ۲۸ جدول داده) + `docker-compose*.yml` + `.env` |
| برگشت | `docker tag atlas/etebar:rollback-14050808 atlas/etebar:local` + همان `up` (migration افزایشی ⇒ DB برنمی‌گردد) |

## دود (روی origin، `127.0.0.1:3012` با `Host: tavonigas.ir`)

| | نتیجه |
|---|---|
| `/`، `/login` | 200، 200 |
| callback زیبال بی کوکی | **307** ⇒ `/dashboard/my-shares?payment=failed` (نه 401) |
| `GET /api/personnel` بی کوکی | 401 |
| `GET /api/personnel` با نشست PERSONNEL | **403** — JWE ساختگی (`id` ناموجود، نقش PERSONNEL، امضا با `NEXTAUTH_SECRET` خود کانتینر، ۵ دقیقه) چون رمز PERSONNEL واقعی در دست نیست؛ `jwt` callback دیتابیس نمی‌خواند. `/api/shares/me` با همان ⇒ 404 (کاربر نیست) = نشست رمزگشایی شد |

دود مرورگر بیرونی (پشت آروان) زده نشد — صرفه‌جویی توکن به دستور سعید.

## منتظر سعید

1. **گام ۶ — تطبیق با پنل زیبال.** ردیف `PENDING`/`CANCELLED` نیست؛ دو خرید `FAILED` با `trackId` هست (کسی که پولش کسر شده ولی callback ۴۰۱ خورده همین شکل را دارد):
   - `4688357609` — ۱۴۰۵/۰۴/۲۸، ۲۰ سهم، ۲۰٬۰۰۰٬۰۰۰ + کارمزد ۵۰۰٬۰۰۰ ریال
   - `4862524766` — ۱۴۰۵/۰۷/۲۹، ۱۰ سهم، ۱۰٬۰۰۰٬۰۰۰ + کارمزد ۵۰۰٬۰۰۰ ریال

   اگر در پنل «موفق» است ⇒ وجه گرفته شده و سهم ثبت نشده — تصمیم سعید (اعمال دستی یا بازگشت وجه). ۱۶ `FAILED` دیگر `trackId` ندارند (به درگاه نرسیدند).
2. **گام ۷ — دو شناسه‌ی قالب SMS.ir:** `ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID`، `ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID` ⇒ `/opt/atlas-stack/.env` ⇒ همان `up`. تا آن موقع خالی ⇒ فقط یک خط لاگ.
3. **main:** ادغام روی شاخه‌ی محلی `etb-m9-phase-b` است (push نشد). fast-forward ی `main` در checkout اصلی را `sessions.jsonl` ی کثیف (نوشته‌ی سشن‌های دیگر) می‌بندد ⇒ هر وقت دفتر کامیت شد: `git merge --ff-only etb-m9-phase-b` در checkout اصلی.
4. بندهای باز ETB-M6 سر جایشان (پروفایل خرید مدیرعامل، تحمل «سید»، موبایل ADMIN production).
5. tech01 (ETB-M8) روی `shared/etebar/etb-m7` registration-v2/landing-session/credit-toggle/my-shares-v2 را دارد و «پرامپت deploy» می‌نویسد — deploy بعدی از روی `dd12ce98` حساب کند.

---

## deploy دوم — کل etb-m7 + کارهای باقی ETB-M8 (۱۴۰۵/۰۸/۰۸، تأیید سعید در همین سشن)

سعید: «کارهای باقی‌مانده را تمام کن و کامل همه را پیاده‌سازی کن؛ تست مرورگری را من در production انجام می‌دهم» (tech01 تا یکشنبه اعتبار ندارد).

| | |
|---|---|
| کد | `f2cff563` = `dd12ce98` + `shared/etebar/etb-m7@bcf8690b` (`6cba27de`) + کارت‌های باقی: my-shares-v2 ۰۱ `d3624e6a` (بی آن گیت `3b795f62` خرید را می‌بست)، credit ۰۵ `56ebca30`، landing ۰۵ `c086c803`، اسناد `ba841d89` `b43269f5` `1bababd2` `ae407d33`، PACKها `f2cff563`. tsc کل اپ ۰، vitest ۱۵۰/۱۵۰ |
| migration | `20261030120000_add_registration_approval`، `20261030140000_add_profile_confirmation` — applied (افزایشی) |
| سلامت | healthy؛ بقیه‌ی کانتینرها دست‌نخورده |
| بکاپ | `etebar_db-pre-full-20261030T1817Z.dump` در همان پوشه (همه‌ی dumpها `chmod 600`)؛ ایمیج برگشت `atlas/etebar:rollback-14050808-b` (= `dd12ce98`)، و `rollback-14050808` (= `04b816d1`) |
| دود | `/` 200 و **واردشده هم 200 (دیگر ⇒ داشبورد نیست)**، `/login` `/register` `/register/personnel/step-1` 200، callback 307، PERSONNEL ⇒ 403 |
| ISR | `canonical` بعد از start تا ~۳ دقیقه `http://localhost:3002` است (env زمان build)، بعد خودش `https://tavonigas.ir` شد. پس از هر deploy همین را بسنج؛ build-arg کردن در `docker/prod/Dockerfile` کار بعدی است |

**منتظر سعید (افزون بر بالا):** تست مرورگری production (۰۷-verify هر بسته = ⏭)؛ ۲ شناسه‌ی قالب پیامک ثبت‌نام (`ETEBAR_SMS_REGISTRATION_{APPROVED,REJECTED}_TEMPLATE_ID`)؛ روشن کردن ماژول اعتبار فقط پس از ساخت صفحه‌های اعتبار عضو (`CREDIT_MODULE.md` §۷)؛ سه پیش‌فرض مدیر my-shares-v2 در `CHANGELOG.md`.
**tech01:** کارش روی `etb-m9-phase-b` تمام شد — از `f2cff563` ادامه دهد، نه از `etb-m7`.

---

## deploy سوم — dashboard-polish (۱۴۰۵/۰۸/۰۸ شب)

production = **`3fb03651`** (کارت‌های A–E، `docs/etebar/tasks/dashboard-polish/PACK.md`). بی migration. بکاپ `etebar_db-pre-polish-20261030T2010Z.dump`؛
برگشت `atlas/etebar:rollback-14050808-c` (= `f2cff563`). دود: `/` `/login` 200، `/dashboard/my-shares` بی نشست 307؛ `/api/shares` با هر فیلتر تازه 200
(کامل ۳ + ناقص ۳۴۱ = ۳۴۴). پیامک production روشن (`ETEBAR_SMS_DEV_MODE=false`؛ بین ۲۲:۰۰ و ۲۳:۳۰ برای تست سعید `true` بود).
باز: دیالوگ خرید هنوز ریال (صفحه تومان)؛ نمودار ترازنامه منتظر ارقام تعاونی؛ «خانه» ی نوار پایین ⇒ `/`.

## deploy چهارم — round 2 (۱۴۰۵/۰۸/۰۹ ۰۰:۱۰)

production = **`4a2c6db9`** (برچسب «سهام من» زیر دکمه‌ی وسط نوار پایین، هیروی پروفایل، محو تصویر کارت دوم، `Hourglass` به‌جای قفل، کاور ترازنامه فقط «به‌زودی»، فوتر «پیاده‌سازی توسط شرکت آتیلیس» زیر متن تعاونی در موبایل). بی migration، healthy، `/` `/login` 200.
برگشت: `atlas/etebar:rollback-14050809` (= `3fb03651`) + همان up.

## کار باز برای جانشین (ETB)
1. **بج هیروی پروفایل** «پرسنل / سهامدار» نشان می‌دهد؛ باید مثل منوی هدر از `/api/auth/membership` («سهامدار» یا «پرسنل») بخواند — کارت کوچک.
2. دیالوگ خرید هنوز ریال (صفحه تومان) — تصمیم سعید.
3. نمودار ترازنامه منتظر ارقام تعاونی. تست مرورگری production با سعید.
4. منتظر سعید: دو trackId زیبال (`4688357609`، `4862524766`)؛ ۴ شناسه‌ی قالب SMS.ir.
5. main: `git merge --ff-only etb-m9-phase-b` در checkout اصلی پس از کامیت دفتر کثیف. worktree ها: `.claude/worktrees/etb-m9` (شاخه `etb-m9-phase-b`)، `.claude/worktrees/etb-m9-ui` (ادغام‌شده، قابل حذف). tech01 از سر `etb-m9-phase-b` ادامه دهد.

## deploy پنجم — ETB-M10 (۱۴۰۵/۰۸/۰۹ ۰۴:۵۵)

production = **`94b2c2b7`** (بج هیروی پروفایل از `/api/auth/membership`: «سهامدار» یا «پرسنل»). بی migration، healthy، `/` `/login` 200؛ بقیه‌ی کانتینرها دست‌نخورده.
برگشت: `atlas/etebar:rollback-14050809-b` (= `4a2c6db9`) + همان up.
گیر راه: build اول در unpack با `disk quota exceeded` افتاد — rootfs ی CT 103 پر بود (Bash همه‌ی سشن‌ها از کار افتاد). سعید `pct resize 103 rootfs +4G` زد؛ تگ‌های dev `f2cff563` `3fb03651` `dd12ce98` پاک شد. استخر میزبان local-zfs ۹۴٪ ⇒ سپرده به CORE-M41 (`9d55c57a`).

## کار باز برای جانشین (ETB) — به‌روز
1. دیالوگ خرید هنوز ریال (صفحه تومان) — تصمیم سعید.
2. نمودار ترازنامه منتظر ارقام تعاونی؛ تست مرورگری production با سعید.
3. منتظر سعید: دو trackId زیبال (`4688357609`، `4862524766`)؛ ۴ شناسه‌ی قالب SMS.ir.
4. main: `git merge --ff-only etb-m9-phase-b` در checkout اصلی پس از کامیت دفتر کثیف.

## deploy ششم — باگ دکمه‌ی تأیید (۱۴۰۵/۰۸/۰۹ ۱۵:۰۰، از سعید با PMO-M26)

باگ: عضو کامل که فقط تأیید نکرده بود (`PROFILE_NOT_CONFIRMED`) در کارت «سهام من» هشدار «مرور و تأیید کنید» بی‌دکمه و دکمه‌ی خرید غیرفعال می‌دید؛ تأیید خودش مرحله‌ی اول دیالوگ خرید است ⇒ راهی به درگاه نبود.
اصلاح `f53a38f8`: `lib/personnel/share-plan-state.ts` (`purchaseBlockingReason`) — این دلیل کارت را نمی‌بندد؛ سرور (`/api/shares/purchase`) گیت را مثل قبل نگه می‌دارد. vitest ۲۵۹/۲۵۹، tsc ۰.
production = **`f53a38f8`**، healthy، `/` `/login` 200. بکاپ `etebar_db-pre-confirmfix-20261031T1129Z.dump`؛ برگشت `atlas/etebar:rollback-14050809-c` (= `94b2c2b7`). تست مرورگری production: سعید.
