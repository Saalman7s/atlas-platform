# HANDOFF — ETB-M19: چک‌باکس نامرئی + قفل خرید مقبلی (۱۴۰۵/۰۸/۱۸)

> production روی `400e6951` (ایمیج `atlas/etebar:etbm19d` = `:local`؛ rollback یک قدم: `rollback-etbm19d`). push نشد. دسترسی: `ssh -F <ssh.cfg ی HANDOFF_ETB-M17> tav`.

## انجام شد
| کار | وضع |
|---|---|
| چک‌باکس نامرئی | `3b635ca8` — علت با مرورگر: CSS سالم بود (`size-5`، `border-input` و… در CSS تولیدشده هست)؛ حاشیه‌ی `border-input` (zinc-200) روی سفید ≈ ۱.۳:۱ (تیره هم ۱.۳:۱) — عین upstream ی مترونیک (React `checkbox.tsx` و HTML `.kt-checkbox` هر دو `--input`). رفع در کامپوننت مشترک `packages/core/ui/components/ui/checkbox.tsx`: `border-muted-foreground shadow-xs` (drift عمدی، کامنت در فایل) ⇒ ۴.۸۳:۱ روشن / ۴.۱۲:۱ تیره؛ یک ویرگول اضافه در رشته‌ی cva هم حذف شد. همه‌ی اپ‌ها این را می‌گیرند. همه‌ی `<Checkbox>` های etebar همان کامپوننت‌اند (بی override)؛ `supplier-form` چک‌باکس بومی مرورگر است و دیده می‌شود |
| تست مرورگری dev | step-1 ثبت‌نام: دیده می‌شود، روشن/تیره، 1280/390؛ `signup-submit` بی تیک غیرفعال، با تیک فعال. دیالوگ خرید و جدول‌ها در dev قابل رسیدن نبودند (fixture پروفایل ناقص، ۰ ردیف) — همان کامپوننت. BROWSER_NOTES به‌روز شد |
| مقبلی (دستور سعید از PMO-M36) | علت: دو ردیف `SharePurchase` با `PENDING` بی trackId (۱۴۰۵/۰۸/۱۷ ۰۵:۴۴ UTC، هم‌زمان با deploy ی M17). `POST /api/shares/purchase` PENDING ی >۳۰ دقیقه را لغو می‌کرد، ولی `GET /api/shares/me` هر PENDING را «باز» می‌شمرد ⇒ `purchaseRule=BLOCKED` ⇒ دکمه‌ی خرید برای همیشه غیرفعال بی پیام. رفع داده: همان ۲ ردیف ⇒ `CANCELLED` (تنها ردیف‌های این وضعیت در کل prod؛ بکاپ CSV کنار dump). همه‌ی گیت‌هایش سبز (LISTED، PRESENT، احراز، موبایل، تأیید پروفایل)؛ باید دقیقاً ۲۰ سهم بخرد |
| رفع کد قفل | `d1e0916f` — `isOpenPurchase()` + `STALE_PENDING_MINUTES` در `lib/personnel/share-purchase-rules.ts`، یک تعریف برای me و purchase؛ `requestZibalPayment` خطای شبکه را می‌گیرد و timeout ۲۰ ثانیه دارد ⇒ ردیف‌ها FAILED می‌شوند نه PENDING ی یتیم. spec: ۱۰۱ سبز |
| deploy دوازدهم و سیزدهم | build روی dev (`turbo-build.sh etebar`) ⇒ `docker save \| gzip \| ssh tav docker load`. بکاپ `/opt/atlas-stack/backup/etebar-deploy-etbm19-14050818/` (dump `etebar_db-pre-etbm19-20261109T0631Z.dump`، compose، `.env`، `etbm19-stale-pending.csv`). rollback: `docker tag atlas/etebar:rollback-etbm19b atlas/etebar:local` (فقط چک‌باکس) یا `rollback-etbm19` (پیش از M19) + `cd /opt/atlas-stack && sudo -n docker compose up -d --no-build --no-deps --force-recreate etebar`. migration نداشت. دود: `/` `/login` `/register/personnel/step-1` 200، `/dashboard/*` 307، API 401، healthy |
| جهانبخش (مهدی) | مشکل سمت ما نیست: ۷ تلاش، همه به درگاه رسیده؛ callback به `https://tavonigas.ir/api/shares/payment-callback` می‌رسد؛ استعلام زیبال status=3/-1، پولی کسر نشده؛ آخرین بار (۰۷:۲۷ UTC) کارت وارد شده و سامان (sep) رد کرده. متن صفحه‌ی بانک از او خواسته شد. یک ردیف دوقلوی او هم ادغام شد |
| ردیف‌های تکراری رُستر | ۱۰۳ گروه / ۱۱۲ دوقلوی بی کد ملی (فقط کد پرسنلی؛ بارگذاری اولیه ۱۴۰۵/۰۳/۲۸). ۲۳ ردیف اصلی NOT_LISTED بودند چون فهرست ۰۶/۲۴ با کد پرسنلی به دوقلو خورده بود. با تأیید سعید: ۹۳ جفت ادغام شد (کد پرسنلی و رُستر روی ردیف اصلی، ۵ CreditRequest قدیمی منتقل، دوقلو soft-delete)، بکاپ `etebar_db-pre-merge-20261109T0739Z.dump` + `etbm19-merge-*.csv` در همان پوشه‌ی بکاپ. همه‌ی ۲۳ نفر LISTED شدند |
| رفع ریشه‌ی ایمپورت | `0d888ce4` — `plan-list.ts` وقتی ردیف با کد تطبیق می‌خورد و رکورد هم‌نامی با کد مکمل هست، `POSSIBLE_DUPLICATE` گزارش می‌کند (بی ادغام خودکار). ۴۸ تست roster-import سبز. deploy چهاردهم، healthy |
| حلقه‌ی OTP ثبت‌نام (ابراهیمی 0915****790) | موبایل در DB نبود (ثبت‌نام به register نرسیده). علت: وضعیت step-1..3 فقط در sessionStorage؛ رفتن به برنامه‌ی پیامک ⇒ زبانه از نو ⇒ step-2/3 ⇒ step-1 بی موبایل ⇒ `/login`. `400e6951` — `lib/registration/signup-storage.ts` (session + localStorage، TTL ۳۰ دقیقه، پاک پس از register). تست dev در ۳۹۰px: مسیر عادی، زبانه‌ی تازه روی step-2، پاک شدن کلید — هر سه سبز. deploy پانزدهم، healthy |

## باز
1. خرید واقعی مقبلی روی prod هنوز دیده نشده — سعید پیامک می‌دهد؛ بعد `SharePurchase` او را بسنجید (PAID یا FAILED با gatewayStatus).
2. دیالوگ خرید با چک‌باکس تازه در مرورگر تست نشد (dev داده ندارد)؛ دود prod فقط HTTP.
3. ۷۰ ردیف `FAILED` با `gatewayStatus=-1` و ۵۶ با `3` (لغو کاربر) در prod — بررسی نشد که همه رهاشده‌ی واقعی‌اند.
4. گروه‌های دستی تکراری (دو‌دوقلو یا هم‌نام چندنفره: علی اکبری، محمد نخعی، مهدی اسماعیلی، هادی برزویی، امید جعفری ثانی، بهنام خطیب، حامد رضایی، حسن زارع خاس، حمید قاسمی، علی ابراهیمی، علی اصغر حاجیان، محمد اقبالی؛ متعارض: محمد زارع سعدآباد، کامران خانی) — همه‌ی ردیف‌های اصلی LISTED‌اند؛ برای ادغام، کد ملی از تعاونی لازم است.
5. ثبت‌نام واقعی ابراهیمی پس از deploy دیده نشده؛ ردیف رُستر احتمالی‌اش «علی ابراهیمی» با کد پرسنلی 689798 است.
6. بازهای HANDOFF_ETB-M17 (پیامک تأیید ثبت‌نام) سر جایشان.
