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
