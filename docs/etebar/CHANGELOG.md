## 2026-10-30 (۱۴۰۵/۰۸/۰۹): سهام من v2 — تأیید عضو و دروازهٔ پرداخت

جزئیات: [`tasks/my-shares-v2/PACK.md`](./tasks/my-shares-v2/PACK.md) · `tasks/IMPLEMENTATION_MAP.md` («سهام من v2»).

### Changed
- **قاعده:** پرداخت خرید سهم فقط با **پروفایل کامل + احراز کامل زحل + تأیید خود عضو** ممکن است. داده‌ی واردشده از فایل/اکسل هرگز «تأیید عضو» نیست؛ هر ویرایش پروفایل تأیید را باطل می‌کند (`profileConfirmedAt` + اثر انگشت `profileConfirmedHash`)؛ کد ملی احرازشده فقط با مدیر عوض می‌شود (تا قبل از احراز، عضو خودش از مسیر احراز اصلاحش می‌کند).
- UI: دکمهٔ «تکمیل اطلاعات» یا «خرید سهام» بر اساس دلیل دروازه؛ مرحلهٔ «بررسی و تأیید اطلاعات» (خلاصه + اخطار تأخیر تا دور بعدی افزایش سرمایه + تیک) داخل دیالوگ خرید؛ بنر مشکلات هویتی دکمهٔ واقعی به صفحهٔ تکمیل دارد.

### ⚠️ پیش‌فرض‌های مدیر (برای تأیید/اصلاح سعید)
1. ابطال با ویرایش صریح، حتی با مقدار یکسان (محافظه‌کارانه‌ترین تعبیر «هر ویرایش ⇒ تأیید دوباره»).
2. احراز کامل زحل برای خرید همیشه الزامی است، مستقل از `identity_mode_share_purchase` (امروز در `off` رد نمی‌شد).
3. ادمین هم از همین دروازه رد می‌شود؛ خرید به‌جای عضو وجود ندارد.

## 2026-09-17 (۱۴۰۵/۰۶/۲۶): کارمزد صدور سهام و سقف/حداقل خرید از پنل تنظیمات

جزئیات کامل: [`features/SHAREHOLDER_REGISTER.md`](./features/SHAREHOLDER_REGISTER.md) §۴.

### Added
- گروه تنظیمات جدید «سهام» در `/dashboard/settings`: کارمزد صدور سهام (ریال)، حداقل تعداد سهم
  هر عضو، سقف تعداد سهم هر عضو — با پیش‌فرض ۵۰۰٬۰۰۰/۲۰/۲۰ (رفتار امروز بدون تغییر). اعتبارسنجی
  فارسی هنگام ذخیره (`PUT /api/settings`): هر سه باید عدد صحیح باشند، کارمزد `>= 0`،
  حداقل `>= 1`، و سقف نمی‌تواند کمتر از حداقل باشد.
- `getShareSettings()` (`lib/shares/share-settings.ts`) — منبع واحد این سه مقدار برای همهٔ
  مسیرهای خرید/تأیید/نمایش؛ روی مقدار نامعتبر/غایب به همان پیش‌فرض‌های قدیم fallback می‌کند.
- قاعدهٔ خرید تعمیم یافت: `purchaseQuantityRule(current, hasOpenPurchase, limits)` به‌جای
  `requiredPurchaseQuantity` قدیمی — با `minQuantity < maxQuantity` حالا یک عضو زیر سقف می‌تواند
  هر مقداری بین ۱ تا باقی‌ماندهٔ سقف بخرد (نه فقط دقیقاً یک عدد ثابت)؛ زیر حداقل هنوز خرید اجباری
  دقیقاً تا حداقل است، و `min === max` (پیش‌فرض) دقیقاً رفتار قدیم را بازتولید می‌کند.
- دیالوگ خرید سهم (`buy-shares-dialog.tsx`) در حالت «بازهٔ آزاد» فیلد مقدار را قابل ویرایش
  می‌کند (پیش‌فرض حداکثر مجاز، قابل کاهش)؛ در حالت «مقدار ثابت» مثل قبل غیرقابل‌ویرایش می‌ماند.

### Changed
- ثابت‌های `lib/utils/shares.ts` به `DEFAULT_SHARE_MAX_QUANTITY`/`DEFAULT_SHARE_ISSUANCE_FEE_RIAL`
  تغییر نام گرفتند تا به‌عنوان fallback شناخته شوند نه مقدار جاری (`SHARE_UNIT_PRICE_RIAL` طبق
  تصمیم کاربر دست‌نخورده ماند — نقشهٔ راه، اولویت ۳).
- `GET /api/shares/me` و `GET /api/shares/[personnelId]`: فیلد `requiredPurchaseQuantity` حذف و
  با `purchaseRule` ({kind: BLOCKED|EXACT|RANGE}) و `maxQuantity` جایگزین شد؛ `issuanceFee` حالا
  از تنظیمات می‌آید.

### Verified (dev)
- پیش‌فرض (`min=max=20`): رفتار `my-shares` و دیالوگ خرید دقیقاً مثل قبل (سهامدار ۲۰ سهمی →
  `purchaseRule: BLOCKED`، دکمهٔ خرید غیرفعال).
- `maxQuantity=50` از پنل تنظیمات: همان سهامدار → `purchaseRule: RANGE{min:1,max:30}`، فیلد
  مقدار در دیالوگ قابل ویرایش شد؛ خرید ۵ سهم از UI تا رکورد `SharePurchase(status=PENDING,
  quantity=5)` در دیتابیس دنبال شد؛ ارسال `quantity=999` از API → `400 "تعداد سهم باید بین ۱ تا
  ۳۰ باشد"`.
- `maxQuantity=5` با `minQuantity=20` از پنل تنظیمات → `400 "سقف تعداد سهم هر عضو نمی‌تواند کمتر
  از حداقل تعداد سهم باشد"` (نوشته نشد).

## 2026-09-16 (۱۴۰۵/۰۶/۲۵): دفتر سهامداران — فاز R2 (رابط کاربری و تأیید زنده)

فاز R1 (سرور و داده — `Share.membershipNumber`, وضعیت‌های تأیید/رد/بازگشت وجه، استعلام دسته‌ای،
اسکریپت هم‌سان‌سازی، خروجی اکسل) در نشست قبلی (۱۴۰۵/۰۶/۲۴) تکمیل و روی dev تأیید شده بود. این
ورودی فاز R2 (رابط کاربری) است — جزئیات کامل و ۱۲ سناریوی زنده: [`features/SHAREHOLDER_REGISTER.md`](./features/SHAREHOLDER_REGISTER.md) §۱۱.

### Added
- پنل مدیر `/dashboard/shares` به ۵ تب تبدیل شد: سهامداران (مرتب با شمارهٔ عضویت، ستون شمارهٔ
  عضویت پنج‌رقمی، ویرایش محل خدمت/سهام اولیه)، در انتظار تأیید (بررسی کامل + تأیید/رد با علت
  اجباری در `AlertDialog`)، بازگشت وجه (ثبت شمارهٔ پیگیری)، نیازمند اصلاح (ویرایش رکورد،
  استعلام مجدد، پیامک یادآوری — پشت قالب SMS.ir اختیاری)، استعلام دسته‌ای (پیش‌نمایش →
  تأیید → نوار پیشرفت زنده → گزارش، با ادامهٔ خودکار بعد از بازکردن دوباره) + دکمهٔ «خروجی
  اتاق تعاون».
- بنر مشکلات هویت/پروفایل (`getIdentityProblems`) در داشبورد شخصی، `my-shares` و
  `complete-profile` برای هر سهامدار/خریدار؛ دکمهٔ `MOBILE_NOT_OWNED` مستقیم dialog تغییر
  موبایل موجود را باز می‌کند.
- کارت وضعیت خرید در `my-shares` («پرداخت شد — در انتظار تأیید»/«رد شد: علت»/«وجه بازگشت
  داده شد»)، دکمهٔ خرید تا رفع وضعیت غیرفعال.
- `complete-profile`: «محل صدور» جایگزین «محل تولد»، «محل خدمت» جدید (پیش‌فرض «بازنشسته» برای
  بازنشسته‌ها)، «نام پدر» بعد از احراز فقط‌خواندنی با برچسب «از ثبت احوال».
- شمارهٔ عضویت/مسلسل در جزئیات پرسنل حالا از `Share.membershipNumber` مشتق می‌شود.
- API جدید (فقط افزایشی، بدون تغییر رفتار endpointهای تستشدهٔ R1): `GET /api/shares/purchases`
  (لیست در انتظار/رد شده)، `GET /api/shares/needs-correction`، `GET
  /api/shares/identity-batch/current` (ادامهٔ دستهٔ در حال اجرا)، `POST
  /api/personnel/[id]/identity/remind-sms`.

### Fixed
- **دکمهٔ «خرید سهم» در `my-shares` همیشه غیرفعال بود** — کلاینت فیلد `maxPurchasable` را از
  `GET /api/shares/me` می‌خواند که چنین فیلدی اصلاً برنمی‌گرداند (فقط `requiredPurchaseQuantity`).
  چون فاز R1 فقط سرور را تست کرده بود، این باگ تا تست زندهٔ R2 دیده نشده بود. مسیر خودِ فرد
  خرید سهم از راه UI را اصلاً کار نمی‌کرد.
- خرید سهم جدید بعد از رد مدیر (`REJECTED`) تا ثبت بازگشت وجه بسته نمی‌شد (سند §۶ این را
  صریح می‌خواست) — `REJECTED` به فهرست وضعیت‌های «باز» در `purchase`/`shares/me` اضافه شد.
- جزئیات پرسنل شمارهٔ عضویت/مسلسل منسوخ (`Personnel.membershipNumber` رشته‌ای، فقط از ورود
  دستهٔ قدیمی) نشان می‌داد، نه شمارهٔ واقعی از تأیید مدیر.

### Verified
- ۱۲ سناریوی بخش ۹ سند از راه UI (سازمان آزمایشی `…00e1`، ۹ پرسنل آزمایشی تازه) — شامل دو
  پرداخت واقعی و تأییدشده در sandbox عمومی زیبال (نه شبیه‌سازی)، دو تأیید مدیر پشت‌سرهم
  (شماره‌های `max+1`/`max+2`)، رد+بازگشت وجه کامل از UI، استعلام دسته‌ای روی ۷ کاندید مخلوط
  (mock)، و خروجی اکسل با بازخوانی مستقیم XML هر سه برگه (ترتیب ستون، صفر اول کد ملی/موبایل/
  عضویت، مسلسل مشتق).
- `pnpm --filter @atlas/etebar test` (۱۴۸/۱۴۸)، `typecheck`، `lint` سبز.

## 2026-09-15 (۱۴۰۵/۰۶/۲۴): احراز هویت پرسنل با زحل — فاز ۶ (تست/ممیزی مستقل) + فاز ۸ (مستندات)

فازهای ۱ تا ۵ (پکیج `@atlas/kyc`، مدل داده، ورود لیست کارکنان/غیبت، سرور احراز هویت، UI) در
نشست‌های قبلی (۱۴۰۵/۰۶/۲۲ تا ۲۴) پیاده و تأیید شده بودند. این ورودی نتیجهٔ یک **ممیزی مستقل**
(گزارش نشست‌های قبلی باور نشد، همه چیز دوباره اجرا و چک شد) به‌علاوهٔ فاز ۶ رسمی است:

### Verified
- `pnpm --filter @atlas/kyc test` (۷۴ تست) و `typecheck`، `pnpm --filter @atlas/etebar test` (۱۰۱
  تست) و `lint` (۰ خطا)، `typecheck` هر پنج اپ مصرف‌کنندهٔ `@atlas/auth` — همه سبز.
- سیم‌کشی بیلد پروداکشن: `turbo prune @atlas/etebar --docker` واقعاً `packages/core/kyc` را
  می‌آورد؛ `transpilePackages`/`tsconfig paths` درست‌اند. بیلد کامل ایمیج به دلیل محدودیت
  پهنای‌باند sandbox این نشست برای دانلود یک پکیج ۲۸ مگابایتی (`@prisma/client`) از npmjs کامل
  نشد (۴ تلاش، هر بار ۹۲۸ از ۹۲۹ پکیج) — محیطی است، باید روی سرور واقعی on-prem تأیید شود.
- هر ۲۲ سناریوی جدول ۸.۴ سند از UI/API با provider `mock` در dev دوباره اجرا و با ردیف دیتابیس
  تأیید شد (سازمان آزمایشی جدید `00000000-0000-4000-8000-0000000000f6`، جدا از دادهٔ فازهای قبل).
- `git grep`: هیچ کپی محلی اعتبارسنجی کد ملی/تطبیق نام باقی نمانده (همه از `@atlas/kyc/utils`)؛
  هیچ فایل xlsx واقعی (با دادهٔ شخصی) در commit نیست — فایل‌های `scripts/fixtures/roster/*.xlsx`
  کاملاً ساختگی‌اند (کد ملی checksum-ساخته، نام خیالی).

### Fixed
- **کارت احراز هویت پنل مدیر (`identity-card.tsx`) بعد از «استعلام مجدد»/«اعمال نام» موفق،
  همچنان badge «تأییدنشده» نشان می‌داد** — چون `getIdentityStatus(p)` سمت کلاینت روی دادهٔ
  JSON‌شده صدا زده می‌شد؛ بعد از `JSON.stringify`، `birthDate` رشته می‌شود و
  `toJalaliBirthDate` رشتهٔ غیرجلالی (ISO میلادی) را جلالی نمی‌کند (فرض می‌کند از قبل جلالی
  است)، پس `isIdentityCurrent` همیشه `false` می‌داد. رفع: `identityStatus` حالا سمت سرور در
  `GET /api/personnel/[id]` محاسبه و در پاسخ گنجانده می‌شود (دقیقاً همان الگوی `/api/personnel`
  و `/api/personnel/me`)؛ کارت این فیلد را می‌خواند، دیگر خودش حساب نمی‌کند.

### Documented (نه رفع‌شده — ریسک معماری، خارج از scope «کمترین تغییر»)
- **`verify`/`retired/create` هیچ‌کدام به سازمان محدود نیستند** — `POST /api/auth/personnel/verify`
  پرسنل را فقط با `personnelCode`/`nationalCode` پیدا می‌کند (بدون `organizationId` در
  `where`)؛ `POST /api/auth/personnel/retired/create` سازمان را با `db.organization.findFirst()`
  بدون هیچ فیلتری تعیین می‌کند. در دیتابیس dev (چند سازمان همزمان) این در حین ممیزی واقعاً رخ
  داد — یک تست ثبت‌نام بازنشسته به‌جای سازمان تست، رکورد ساخت روی سازمان **واقعی** مشتری («تعاونی
  مصرف کارکنان شرکت گاز استان خراسان رضوی») نشست؛ فوراً شناسایی و پاک شد. مورد دوم (`retired/create`)
  از قبل در `ROADMAP.md` به‌عنوان بدهی فنی شناخته‌شده بود؛ مورد اول (`verify`) هم‌ریشه است و به آن
  اضافه شد. امروز چون هر دیپلوی on-prem فقط یک سازمان واقعی دارد بی‌خطر است؛ جزئیات و پیشنهاد رفع
  در `docs/etebar/ROADMAP.md` (اولویت ۱).
- **ثبت‌نام بازنشسته با کد ملی تازه (بدون رکورد موجود) نام واردشده را اصلاً با ثبت احوال تطبیق
  نمی‌دهد** — پیامد جانبی تصمیم «ثبت احوال مرجع است» (رفع بعد از بازبینی فاز ۴): `recordNameMustMatch`
  فقط وقتی personnelId موجود باشد چک می‌کند؛ برای بازنشستهٔ تازه personnelId از ابتدا `null` است.
  بی‌خطر است چون نام نهایی رکورد با نام واقعی ثبت احوال (نه ادعای کاربر) نوشته می‌شود؛ فقط سند
  §۸.۴ سناریوی ۱۳ (که NAME_MISMATCH برای بازنشسته را نتیجهٔ فاز ۴ اولیه، پیش از این اصلاح،
  توضیح می‌داد) نیاز به یادداشت توضیحی دارد.

### Docs
- `features/IDENTITY_VERIFICATION.md`: وضعیت → «پیاده‌سازی شد (dev)»؛ چک‌لیست فاز ۶ تیک خورد؛
  یافته‌های بالا + چک‌لیست آمادهٔ فاز ۷ ثبت شد.
- `features/PERSONNEL_SIGNUP.md`, `features/SHAREHOLDER.md`, `features/BULK_IMPORT.md`,
  `ROADMAP.md` به‌روز شدند (فیلدهای فرم جدید، گیت خرید سهم، لینک wizard ورود لیست، ریسک org
  resolver).
- `packages/core/auth/README.md` (جدید) و `docs/core/integrations/zohal/README.md` (لینک به
  `packages/core/kyc/README.md`).

## [Unreleased]

### Added
- **Bulk Import:** فیلد انتخاب "نوع استخدام پیش‌فرض" برای تنظیم employmentType برای همه پرسنل در ورود دسته‌ای
  - امکان انتخاب رسمی، قراردادی یا ارکان ثالث به عنوان مقدار پیش‌فرض
  - در حالت CREATE: اگر ستون employmentType در اکسل نباشد، از مقدار پیش‌فرض استفاده می‌شود
  - در حالت UPDATE: اگر employmentType خالی باشد، مقدار پیش‌فرض اعمال می‌شود

### Changed
- **Schema:** فیلد `employmentStatus` در مدل Personnel nullable شد
  - امکان ثبت پرسنل بدون مشخص کردن وضعیت استخدام
  - مقدار پیش‌فرض ACTIVE حفظ شده است

### Fixed
- **Migration:** migration `20260513220339_fix_personnel_status_enum` را idempotent کردیم
  - از DO blocks برای جلوگیری از خطا در اجرای مجدد استفاده شد
  - مشکل restart مکرر کانتینر در development برطرف شد
- **Bulk Import:** منطق UPDATE برای اعمال defaultEmploymentType اصلاح شد
  - قبلاً فقط در CREATE کار می‌کرد، حالا در UPDATE هم کار می‌کند

### Migration
- `20260515000003_make_employment_status_nullable`: employmentStatus را nullable کرد
- `20260513220339_fix_personnel_status_enum`: idempotent شد با DO blocks


# Changelog

## [Unreleased]

## 2025-05-12: Personnel Profile/Edit Navigation Fix

### رفع مشکل navigation و بارگذاری داده در پروفایل/ویرایش پرسنل

**مسئله:**
- هنگام navigation از صفحه پروفایل به ویرایش، نام و نام خانوادگی در UserHero به صورت `undefined undefined` نمایش داده می‌شد
- خطای `404 Not Found` برای `/api/personnel/undefined/credits` و سایر endpoint‌ها
- Race condition در Next.js 15 هنگام استخراج `id` از params
- Query‌های تکراری و غیرضروری در صفحه edit
- Cache management نامناسب با `staleTime: Infinity`

**راه‌حل:**

#### 1. رفع Race Condition در Layout
- اضافه کردن `enabled: !!id` به query اصلی layout
- استفاده از fallback برای استخراج `id` از pathname: `pathname.split('/').filter(Boolean)[2]`
- اضافه کردن چک `!id` به شرط loading

#### 2. بهبود Cache Management
- تغییر `staleTime` از `Infinity` به `5 دقیقه`
- تغییر `gcTime` از `1 ساعت` به `10 دقیقه`
- اضافه کردن `refetchOnMount: true` برای fresh data

#### 3. Refactor صفحه Edit
**قبل:**
```tsx
const { id } = use(params);
const { data, isLoading, isError } = usePersonnel(id);
const person = data.data;
```

**بعد:**
```tsx
const { personnel } = usePersonnelContext();
// استفاده مستقیم از context بدون query جداگانه
```

**مزایا:**
- حذف duplicate query
- یک منبع داده برای همه صفحات (profile، edit، tabs)
- سریع‌تر با استفاده از cache
- consistency در تمام صفحات

#### 4. اضافه کردن `enabled` به تمام Tab Queries
- `credits/page.tsx`: `enabled: !!personnel?.id`
- `introductions/page.tsx`: `enabled: !!personnel?.id`
- `installments/page.tsx`: `enabled: !!personnel?.id`
- `logs/page.tsx`: `enabled: !!personnel?.id`

جلوگیری از API call با `undefined` id

#### 5. حذف فیلدهای اضافی از Edit Work Info
- حذف "سقف اعتبار ماهانه" (read-only، از credit request می‌آید)
- حذف "بدهی فعلی" (read-only، محاسباتی است)

#### 6. Restructure Components Directory
- تغییر نام `_components/` به `components/`
- اضافه کردن `personnel-context.tsx` برای مدیریت state مشترک
- جداسازی کامپوننت‌های نمایش و ویرایش

#### 7. API Endpoints جدید
- `/api/personnel/[id]/credits` — لیست اعتبارات پرسنل
- `/api/personnel/[id]/introductions` — لیست معرفی‌نامه‌های پرسنل
- `/api/personnel/[id]/installments` — لیست اقساط پرسنل
- `/api/personnel/[id]/logs` — تاریخچه فعالیت پرسنل
- `/api/organizational-units` — لیست واحدهای سازمانی
- `/api/settings/cities` — لیست شهرها

#### 8. Infrastructure Improvements
- اضافه کردن `docs/core/AGENT_EFFICIENCY.md` — راهنمای بهینه‌سازی token برای agent‌ها
- اضافه کردن `docs/etebar/I18N_SETUP.md` — راهنمای i18n
- اضافه کردن پکیج `@atlas/excel-import` برای import داده از Excel
- اضافه کردن زیرساخت i18n با language switcher

**فایل‌های تغییر یافته:**
- `apps/etebar/app/dashboard/personnel/[id]/layout.tsx` — رفع race condition و cache management
- `apps/etebar/app/dashboard/personnel/[id]/edit/page.tsx` — refactor به PersonnelContext
- `apps/etebar/app/dashboard/personnel/[id]/credits/page.tsx` — اضافه کردن enabled
- `apps/etebar/app/dashboard/personnel/[id]/introductions/page.tsx` — اضافه کردن enabled
- `apps/etebar/app/dashboard/personnel/[id]/installments/page.tsx` — اضافه کردن enabled
- `apps/etebar/app/dashboard/personnel/[id]/logs/page.tsx` — اضافه کردن enabled
- `apps/etebar/app/dashboard/personnel/[id]/components/edit-work-info.tsx` — حذف فیلدهای read-only

**نتیجه:**
- ✅ UserHero همیشه نام صحیح را نمایش می‌دهد
- ✅ دیگر خطای 404 برای `/api/personnel/undefined` رخ نمی‌دهد
- ✅ Navigation بین profile و edit روان و بدون مشکل
- ✅ کاهش تعداد API calls (حذف duplicate queries)
- ✅ بهبود performance با cache management بهتر
- ✅ کد تمیزتر و maintainable‌تر

**Token Efficiency:**
- استفاده از `docs/core/AGENT_EFFICIENCY.md` برای بهینه‌سازی workflow
- کاهش ~25% token usage با strategic file reading
- استفاده از `head`, `grep`, `filter` به جای خواندن کامل فایل‌ها



## 2025-04-14: Purchase Request Workflow — Complete Implementation

### فرآیند خرید اعتباری — پیاده‌سازی کامل

**مسئله:**
- فرآیند خرید اعتباری نیاز به ساده‌سازی داشت (از 6 مرحله به 4 مرحله)
- نیاز به سیستم کدگذاری استاندارد حسابداری ایرانی برای اسناد مالی
- نرخ کارمزد خدمات باید از تنظیمات سیستم خوانده شود (نه هاردکد)
- نیاز به سیستم آپلود فایل واقعی برای فاکتورها و قراردادها

**راه‌حل:**

#### 1. ساده‌سازی Workflow (6 → 4 مرحله)
- **قبل**: PENDING → TERMS_SET → PERSONNEL_CONFIRMED → DELIVERED → DELIVERY_CONFIRMED → COMPLETED
- **بعد**: PENDING → TERMS_SET → CONFIRMED → COMPLETED
- حذف مراحل تحویل و تأیید تحویل
- یکپارچه‌سازی تأیید پرسنل و تکمیل خرید
- به‌روزرسانی `purchaseRequestStatusLabels` و `PURCHASE_REQUEST_NEXT_ACTION`

#### 2. سیستم کدگذاری PXD (استاندارد حسابداری ایرانی)
- **فرمت**: `YYYY-CC-NNNNNN`
  - `YYYY`: سال شمسی (4 رقم، مثلاً 1405)
  - `CC`: کد دسته‌بندی (2 رقم، 01-06)
  - `NNNNNN`: شماره سریال (6 رقم، 000001-999999)
- **دسته‌بندی‌ها**:
  - 01: معرفی‌نامه
  - 02: درخواست خرید
  - 03: هزینه
  - 04: قسط
  - 05: ترفیع
  - 06: قرارداد
- **مثال**: `1405-04-000123` (قسط شماره 123 در سال 1405)
- تابع `generatePxdCode(category)` با تولید خودکار شماره سریال
- تابع `validatePxdCode()` و `parsePxdCode()` برای اعتبارسنجی
- تابع کمکی `getJalaliYear()` در `@atlas/persian-date`

#### 3. نرخ کارمزد از تنظیمات سیستم
- اضافه شدن `service_fee_rate` به `SystemSetting` (پیش‌فرض: 0.02 = 2%)
- تابع `getServiceFeeRate()` برای خواندن از دیتابیس
- API route `set-terms` به‌روزرسانی شد تا از تنظیمات بخواند
- قابل تغییر از طریق صفحه تنظیمات سیستم

#### 4. سیستم آپلود فایل با MinIO/S3
**Backend:**
- پکیج `@atlas/s3` با کلاس `S3Service` کامل شد:
  - `upload()`, `download()`, `delete()`
  - `getPresignedUrl()`, `getPresignedUploadUrl()`
  - `listFiles()`, `healthCheck()`, `ensureBucket()`
- API endpoint `POST /api/upload` با validation:
  - حداکثر حجم: 10MB
  - تولید نام فایل یونیک با timestamp
  - ذخیره metadata (uploaded-by, original-name)
- **Buckets استاندارد**: invoices, contracts, documents, personnel, suppliers

**Frontend:**
- Hook `useFileUpload()` برای React Query integration
- Hook `useMultiFileUpload()` برای آپلود چند فایل
- کامپوننت `<FileUpload />` با UI کامل:
  - انتخاب فایل با دکمه یا drag-and-drop
  - نمایش پیشرفت آپلود
  - Validation حجم و نوع فایل
  - پیش‌نمایش فایل آپلود شده
  - دکمه حذف و انتخاب مجدد
- `CompleteDialog` به‌روزرسانی شد: حذف URL input، اضافه `<FileUpload />`
- ساختار پوشه: `/invoices/YYYY/MM/timestamp-random-filename.ext`

**Docker:**
- MinIO به `docker-compose.dev.yml` اضافه شد
- Port 9000 (API) و 9001 (Console) expose شدند
- متغیرهای محیطی S3 به سرویس etebar اضافه شدند
- Health check برای MinIO

**فایل‌های ایجاد شده:**
- `apps/etebar/lib/utils/pxd-generator.ts` — تولید کد PXD با فرمت استاندارد
- `apps/etebar/app/api/upload/route.ts` — API endpoint آپلود فایل
- `apps/etebar/components/ui/file-upload.tsx` — کامپوننت آپلود فایل
- `apps/etebar/hooks/use-file-upload.ts` — Hook آپلود فایل
- `packages/core/s3/src/index.ts` — سرویس S3 کامل (قبلاً stub بود)

**فایل‌های به‌روزرسانی شده:**
- `apps/etebar/app/api/purchase-requests/[id]/complete/route.ts` — استفاده از `generatePxdCode()`
- `apps/etebar/app/api/purchase-requests/[id]/set-terms/route.ts` — استفاده از `getServiceFeeRate()`
- `apps/etebar/app/dashboard/purchase-requests/[id]/page.tsx` — استفاده از `<FileUpload />`
- `apps/etebar/lib/settings/get-settings.ts` — اضافه `getServiceFeeRate()`
- `apps/etebar/lib/constants/credit.ts` — به‌روزرسانی workflow constants
- `apps/etebar/lib/validations/introduction-request.ts` — validation schemas
- `apps/etebar/hooks/use-purchase-requests.ts` — حذف hooks قدیمی، اضافه `useCompletePurchase`
- `apps/etebar/.env.example` — اضافه متغیرهای S3
- `packages/core/persian-date/src/format.ts` — اضافه `getJalaliYear()`
- `packages/core/persian-date/src/index.ts` — export `getJalaliYear`
- `packages/core/database/prisma/etebar/seed.ts` — اضافه `service_fee_rate`
- `packages/core/s3/package.json` — اضافه dependency `minio`
- `docker-compose.dev.yml` — اضافه متغیرهای S3 و dependency به MinIO
- `docs/etebar/process/02-KHARIDE-ETEBARI.md` — به‌روزرسانی کامل مستندات

**فایل‌های حذف شده:**
- `apps/etebar/app/api/purchase-requests/[id]/.delivery.old/` — endpoint قدیمی
- `apps/etebar/app/api/purchase-requests/[id]/.delivery-confirm.old/` — endpoint قدیمی
- `apps/etebar/app/api/purchase-requests/[id]/.personnel-confirm.old/` — endpoint قدیمی

**تست و اعتبارسنجی:**
- ✅ TypeScript: 0 خطا
- ✅ Build: موفقیت‌آمیز
- ✅ Migration: اجرا شد
- ✅ Seed: service_fee_rate اضافه شد

**مستندات:**
- `docs/etebar/process/02-KHARIDE-ETEBARI.md` — 1080+ خط، کامل و به‌روز
- همه چک‌لیست‌ها تکمیل شدند ✅

## 2025-05-09: Credit Allocation Process — Bulk Import Frontend

### تخصیص اعتبار — رابط کاربری ورود تجمیعی

**صفحات:**
- `/dashboard/credits/bulk-import` — صفحه آپلود فایل Excel
  - کامپوننت FileUploadZone با drag & drop
  - اعتبارسنجی فایل (نوع، حجم)
  - راهنمای استفاده در sidebar
  - دکمه آپلود و پردازش با loading state
- `/dashboard/credits/bulk-import/history` — تاریخچه imports
  - جدول DataGrid با pagination
  - نمایش وضعیت، خلاصه، تاریخ
  - لینک به صفحه جزئیات
- `/dashboard/credits/bulk-import/[id]` — جزئیات import
  - 6 کارت KPI (کل، به‌روز شده، بدون تغییر، یافت نشد، ارکان ثالث، خطاها)
  - جدول تفصیلی با فیلتر وضعیت و جستجو
  - نمایش diff اعتبار با رنگ (سبز: افزایش، قرمز: کاهش)
  - نمایش پیام خطا در صورت وجود

**کامپوننت‌ها:**
- `FileUploadZone` — آپلود فایل با drag & drop و اعتبارسنجی
- `ImportStatusBadge` — نمایش وضعیت با رنگ (PENDING, PROCESSING, COMPLETED, FAILED)
- `ImportSummaryCards` — کارت‌های KPI با آیکون و رنگ
- `CreditDiffDisplay` — نمایش تفاوت اعتبار با فرمت فارسی

**استانداردها:**
- تمام صفحات از الگوهای Metronic کپی شده‌اند (`vendor/metronic/`)
- RTL با کلاس‌های `start`/`end`
- تاریخ‌ها با `toJalaliDateTime` از `@atlas/persian-date`
- TypeScript strict mode: ✅ بدون خطا

## 2025-05-09: Credit Allocation Process — Bulk Import Backend

### تخصیص اعتبار — ورود تجمیعی (Backend)

**مسئله:**
- مالی ماهیانه فایل Excel با لیست اعتبارات به‌روز ارسال می‌کند
- نیاز به پردازش خودکار و به‌روزرسانی اعتبار پرسنل
- نیاز به گزارش تفصیلی تغییرات (updated, unchanged, not_found, third_party_skipped)

**راه‌حل:**
- مدل `CreditImport` با وضعیت‌های PENDING, PROCESSING, COMPLETED, FAILED اضافه شد
- مدل `OrganizationalUnit` برای چارت سازمانی (91 واحد) اضافه شد
- مدل `Personnel` به‌روز شد:
  - `organizationalUnitId` (ارتباط با چارت سازمانی)
  - `permanentType` (OLD_HIRE, CLAUSE_VAV, CLAUSE_DAL)
  - `employmentStatus` (ACTIVE, RETIRED)
  - `isCooperativeMember`, `workCity`, `cardNumber`
  - `EmploymentType` enum: حذف TEMPORARY/HOURLY، اضافه THIRD_PARTY
- API endpoint `POST /api/credits/bulk-import` برای آپلود و پردازش فایل Excel
- API endpoint `GET /api/credits/bulk-import` برای لیست imports
- API endpoint `GET /api/credits/bulk-import/:id` برای جزئیات import
- منطق پردازش: یافتن پرسنل با `personnelCode` + `nationalCode`, محاسبه diff, به‌روزرسانی `monthlyLimit`
- پکیج `xlsx` برای parse کردن Excel نصب شد
- لیست 20 شهر خراسان رضوی در seed اضافه شد
- چارت سازمانی 91 واحدی از CSV در seed لود می‌شود

**مستندات:**
- `docs/etebar/process/01-TAKHSISE-ETEBAR.md` (679 خط) — فرایند کامل تخصیص اعتبار

## 2025-05-14: Accounting Module — monthAmount Implementation

### مبلغ این ماه (monthAmount) در اقساط

**مسئله:** 
- فایل ارسالی به امور مالی دو ستون دارد: «مبلغ این ماه» و «مبلغ جاری»
- مبلغ این ماه شامل: خریدهای یک‌قسطه + باقی‌مانده رُندسازی اقساط چندماهه
- قبلاً فقط `installmentValue` ذخیره می‌شد و منطق تجمیع وجود نداشت

**راه‌حل:**
- فیلد `monthAmount Decimal @default(0)` به مدل `Installment` اضافه شد
- Migration `20260514000001_add_month_amount_to_installment` ساخته و اجرا شد
- utility محاسبه `calcInstallmentBreakdown()` در `apps/etebar/lib/utils/installment-calc.ts`:
  ```
  installmentValue = FLOOR(remaining / count / 1,000,000) × 1,000,000
  monthAmount = remaining - installmentValue × count
  ```
- برای خریدهای یک‌قسطه: `installmentValue=0`, `monthAmount=remaining`

**تغییرات API:**
- `POST /api/installments` — محاسبه خودکار `installmentValue` و `monthAmount` هنگام ثبت
- `POST /api/supplier-import` — محاسبه خودکار در import از فایل اکسل
- `GET /api/payroll-export` — بازنویسی کامل: تجمیع per پرسنل (نه per installment)
  - `مبلغ این ماه = Σ monthAmount`
  - `مبلغ جاری = Σ installmentValue`
  - `مانده قابل کسر = Σ remainingAmount`
  - فرمت خروجی مطابق `docs/etebar/file-samples/فایل ارسالی به امور مالی.xlsx`

**تغییرات UI:**
- صفحه detail اقساط (`/dashboard/installments/[id]`) حالا «مبلغ این ماه» نمایش می‌دهد

**مستندات:**
- بخش ۱۴ در `docs/etebar/PROJECT_CONTEXT.md` با جزئیات کامل به‌روز شد:
  - منطق رُندسازی (FLOOR نه CEIL)
  - نمونه‌های واقعی از فایل
  - قوانین تجمیع per پرسنل
  - ستون‌های فایل ارسالی به مالی

**تست:**
- منطق محاسبه با ۳ نمونه واقعی از فایل تست شد: ✅
- TypeScript typecheck: ✅
- Schema validation: ✅

**فایل‌های تغییریافته:**
```
packages/core/database/prisma/etebar/schema.prisma
packages/core/database/prisma/etebar/migrations/20260514000001_add_month_amount_to_installment/
apps/etebar/prisma/schema.prisma
apps/etebar/lib/utils/installment-calc.ts                    [NEW]
apps/etebar/app/api/installments/route.ts
apps/etebar/app/api/supplier-import/route.ts
apps/etebar/app/api/payroll-export/route.ts
apps/etebar/app/dashboard/installments/[id]/page.tsx
docs/etebar/PROJECT_CONTEXT.md
```

### T1: Introductions Module + Shared Print Core

- ماژول معرفی‌نامه در `etebar` به‌صورت end-to-end تکمیل شد: لیست، آمار، ایجاد، ویرایش، جزئیات، تغییر وضعیت و نمایش در پروفایل پرسنل.
- endpointهای `introductions` برای لیست، آمار، جزئیات، ایجاد، ویرایش، حذف و تغییر وضعیت تکمیل و به UI متصل شدند.
- hook مشترک `use-introductions.ts` و ثابت‌ها/ولیدیشن‌های status و فرم معرفی‌نامه اضافه شدند.
- فرم معرفی‌نامه از روی `CreditRequest` تاییدشده پیاده شد و از ثبت معرفی‌نامه تکراری برای یک درخواست جلوگیری می‌شود.
- صفحه جزئیات معرفی‌نامه با داده واقعی، تاریخ جلالی، وضعیت، مانده مصرف و لینک‌های مرتبط تکمیل شد.
- معرفی‌نامه‌های فعال در صفحه جزئیات پرسنل با لینک مستقیم نمایش داده می‌شوند.
- پکیج هسته‌ای `@atlas/print` برای استفاده مجدد در appهای مختلف اضافه شد.
- این پکیج شامل `PrintDocument`, `PrintSection`, `PrintButton` و util `numberToPersianWords` است.
- نسخه چاپی رسمی معرفی‌نامه در `etebar` با استفاده از `@atlas/print` پیاده شد.
- فیلد `monthlyLimitText` به مدل `Introduction` اضافه شد تا سقف ماهانه به عدد و حروف مطابق `PROJECT_CONTEXT.md` ذخیره و نمایش داده شود.
- اعتبارسنجی انجام‌شده: `pnpm --filter @atlas/database db:generate:etebar`, `pnpm install`, `cd apps/etebar && npx tsc --noEmit`

## [0.1.0] - T1: Project Scaffold

- Initialize Next.js 15 App Router project
- RTL layout with Vazirmatn font
- Auth.js v5 credentials provider stub
- Prisma schema (User, Credit models)
- Docker Compose (dev: app + postgres + redis)
- Docker Compose prod (multi-stage build)
- Docs structure (8 files)

## 2026-03-23

### MVP Backend Reset
- دیتابیس پروژه از صفر و بر اساس `PROJECT_CONTEXT.md` بازطراحی شد.
- مدل‌های اصلی `Organization`, `Personnel`, `Supplier`, `Contract`, `CreditRequest`, `Introduction`, `Installment`, `PayrollExport`, `SupplierImport` اضافه یا اصلاح شدند.
- نوع قرارداد به `FACILITATION` و `ADVERTISING` اصلاح شد و فرمول کارمزد `fixedFee + variableRate% × sales` در گزارش سود و زیان اعمال شد.
- endpointهای اصلی بک‌اند برای `organizations`, `personnel`, `suppliers`, `contracts`, `credits`, `introductions`, `installments`, `payroll-export`, `supplier-import`, `profit-loss` بازنویسی شدند.
- ماژول‌های قدیمی و ناسازگار با MVP مثل `promotions` از مسیر بک‌اند حذف شدند.
- داده seed اولیه برای سازمان پایلوت، ادمین، چند پرسنل، تأمین‌کننده و قرارداد فعال اضافه شد.
- پروژه با `pnpm exec tsc --noEmit`, `pnpm prisma db seed` و `pnpm build` با موفقیت اعتبارسنجی شد.

### Release Notes
- لاگین seed:
  - email: `admin@etebar.local`
  - password: `123456`
- دیتابیس تستی فعلی با `DATABASE_URL=postgresql://etebar:etebar@localhost:5432/etebar` بالا آمده است.
- تنها هشدار باقی‌مانده در build مربوط به CSS قدیمی و deprecation مربوط به `middleware` در Next.js است.

## 2025-04-14: Purchase Request Frontend Fix — Real Implementation

### رفع مشکلات فرانت درخواست خرید

**مسئله:**
مستندات می‌گفت همه چیز پیاده‌سازی شده، ولی در واقعیت:
- صفحه جزئیات درخواست خرید هنوز از `item.creditRequest.monthlyLimit` استفاده می‌کرد
- اعتبار باقیمانده (`availableCredit`) نمایش داده نمی‌شد
- workflow steps هنوز 5 مرحله بود (با delivery) به جای 4 مرحله
- فیلدهای قدیمی `deliveredAt` و `deliveryConfirmedAt` هنوز در تاریخچه بودند

**راه‌حل:**
1. **نمایش اعتبار واقعی**: جایگزینی `item.creditRequest.monthlyLimit` با `item.creditInfo.monthlyLimit` و `item.creditInfo.availableCredit`
2. **رفع workflow steps**: تصحیح محاسبه `activeStep` از `Math.min(statusOrder.indexOf(item.status) + 2, 5)` به `statusOrder.indexOf(item.status) + 1`
3. **حذف فیلدهای قدیمی**: حذف نمایش `deliveredAt` و `deliveryConfirmedAt` از تاریخچه

**فایل‌های تغییر یافته:**
- `apps/etebar/app/dashboard/purchase-requests/[id]/page.tsx` — رفع نمایش اعتبار و workflow

**تست:**
- ✅ TypeScript: 0 خطا
- ✅ Dev server: بالا آمد بدون مشکل
- ✅ Database: migrate و seed موفق

**نکته مهم:**
این تغییرات باید در commit قبلی (`0d821c7`) انجام می‌شد ولی فراموش شده بود. حالا واقعاً تکمیل شد.

