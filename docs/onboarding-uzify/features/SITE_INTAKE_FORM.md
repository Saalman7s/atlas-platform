# فرم برداشت نیاز سایت — گسترش UZ-07/گام ۲ و UZ-12

> این سند فقط **مستندسازی برای پیاده‌سازی آینده** است — چیزی از این فایل هنوز کد نشده. هدف: قبل از رسیدن نوبت UZ-07/UZ-12، دیتامدل و منطق تصمیم این گام مشخص باشد تا آن session مستقیم پیاده‌سازی کند، نه دوباره طراحی.

## این فرم دقیقاً چیست

نسخه‌ی دیجیتالِ فرمی که آتیلیس همین الان دستی (پیام ایتا) قبل از شروع هر پروژه‌ی طراحی سایت به مشتری می‌دهد تا وسط کار یا نزدیک تحویل مجبور به تغییر اساسی طراحی نشویم. منبع محتوای فعلی (فارسیِ سوال‌ها، منطق تصمیم چندفروشندگی) اینجاست، نه در این ریپو:

> `~/projects/aatilis_ops/اسناد/فروش/طراحی-سایت/فرم-برداشت-نیاز-طراحی-سایت.md`

**چرا محتوا اینجا کپی نمی‌شود:** طبق قاعده‌ی مخزن `aatilis_ops`، متن فروش/سوالات فارسی آنجا منبع حقیقت است و در `aatilis_ops` هم نگه‌داری/ویرایش می‌شود (شماره‌گذاری، قواعد فروش، به‌روزرسانی توسط Claude در آن مخزن). این سند در `atlas-platform` فقط **دیتامدل، UI flow، و مصرف‌کننده‌های داده** را مشخص می‌کند؛ وقتی زمان پیاده‌سازی رسید، سوال‌ها را از همان فایل بخوان و به فیلد/کامپوننت ترجمه کن — کپی متن فارسی در کد باعث می‌شود بعداً از منبع اصلی جدا بیفتد و در دو جا هم‌زمان ویرایش شود.

## چرا اسکوپش از MVP فعلی UZ-07 بزرگ‌تر است

`tasks/TASKS.md` فعلاً UZ-07 گام ۲ را این‌طور تعریف کرده:

> «brief کسب‌وکار (نوع کسب‌وکار، نام، توضیح کوتاه، صفحات موردنیاز). در MVP فقط ذخیره و انتقال می‌شود؛ مصرف‌کننده‌اش فاز ۲ است»

این کافی برای مسیر ۱ (ساخت با AI، MVP فعلی) بود، ولی تصمیم محصولی جدید (۱۴۰۵/۰۶) این است: **این برداشت نیاز باید در لحظه‌ی خرید هر پلن طراحی سایت گرفته شود — چه ساخت خودکار با AI باشد، چه ساخت دستی توسط خود آتیلیس (فاز ۵ / مسیر کدنویسی اختصاصی، یا هر پروژه‌ی سفارشی خارج از قابلیت فعلی AI مثل فروشگاه چندفروشندگی).** یعنی این گام مخصوص «مسیر AI» نیست؛ مخصوص **هر خرید سایت** است، مستقل از این‌که چه کسی/چه چیزی آن را می‌سازد.

نتیجه: UZ-07 گام ۲ باید از یک brief سبک (۴ فیلد) به همین فرم کامل گسترش پیدا کند، و UZ-12 (`SiteBrief` model) باید از ابتدا با این شکل کامل طراحی شود، نه با ۴ فیلد MVP که بعداً migration بخواهد.

## دیتامدل پیشنهادی — `SiteBrief`

افزودن/جایگزینی تعریف فعلی UZ-12 در `packages/core/database/prisma/aatilis/schema.prisma`:

```prisma
model SiteBrief {
  id        String   @id @default(cuid())
  userId    String
  siteId    String?  // بعد از ساخت سایت پر می‌شود؛ قبلش null

  // ۱. نوع سایت
  siteType        SiteBriefType   // INFO | STORE_SINGLE | STORE_MULTIVENDOR

  // ۲. چندفروشندگی — فقط اگر siteType == STORE_MULTIVENDOR
  vendorOwnPanel        Boolean?
  vendorOwnStorePage    Boolean?
  autoCommission        Boolean?
  vendorPayoutRequest   Boolean?
  vendorOwnShipping     Boolean?
  estimatedVendorCount  Int?
  productApprovalNeeded Boolean?
  // محاسبه‌شده (نه ورودی مستقیم کاربر) — نگاه کن به بخش «منطق تصمیم» پایین‌تر
  multivendorTier       MultivendorTier?  // DOKAN_LITE | DOKAN_PRO | CUSTOM

  // ۳. محصولات
  estimatedProductCount Int?
  hasVariants           Boolean?
  variantAxes           String?   // "رنگ، سایز"
  mediaReady            Boolean?  // عکس/توضیح محصولات آماده است؟
  categories            String[]

  // ۴. پرداخت و ارسال
  paymentGateway   String?
  installments     Boolean?
  shippingMethods  String[]
  shippingPricing  String?

  // ۵. برند و طراحی
  hasLogo          Boolean?
  brandColor       String?
  referenceSites   String[]  // ۲-۳ لینک — مهم‌ترین فیلد این فرم
  avoidNotes       String?

  // ۶. محتوا
  contentOwner     ContentOwner?  // CUSTOMER | AATILIS
  multilingual     Boolean?

  // ۷. دامنه و هاست
  hasDomain        Boolean?
  domainName       String?
  hasOldSite       Boolean?

  // ۸. ارتباط با مشتری نهایی
  smsLogin         Boolean?
  smsOrderStatus   Boolean?
  onlineChat       String?   // "eitaa" | "bale" | null
  socialLink       String?

  // ۹. بودجه و زمان‌بندی
  plan             String?    // پایه/رشد/حرفه‌ای/سازمانی/سفارشی — از لیست قیمت
  deadline         DateTime?  // تاریخ مشخص، نه بازه‌ی مبهم

  // ۱۰. تماس
  contactName      String?
  contactPhone     String?
  contactBestTime  String?

  status           SiteBriefStatus @default(DRAFT) // DRAFT | SUBMITTED | REVIEWED
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
}

enum SiteBriefType {
  INFO
  STORE_SINGLE
  STORE_MULTIVENDOR
}

enum MultivendorTier {
  DOKAN_LITE
  DOKAN_PRO
  CUSTOM
}

enum ContentOwner {
  CUSTOMER
  AATILIS
}

enum SiteBriefStatus {
  DRAFT
  SUBMITTED
  REVIEWED
}
```

## منطق تصمیم — دکان لایت در برابر دکان پرو/سفارشی

این تنها بخش فرم که خروجی‌اش «محاسبه‌شده» است نه صرفاً ذخیره‌ی ورودی. اگر `siteType == STORE_MULTIVENDOR`:

```
اگر یکی از این‌ها true بود → multivendorTier = DOKAN_PRO (یا CUSTOM اگر estimatedVendorCount بزرگ/نیاز خاص بود):
  vendorOwnPanel, vendorOwnStorePage, autoCommission,
  vendorPayoutRequest, vendorOwnShipping, productApprovalNeeded

وگرنه → multivendorTier = DOKAN_LITE
```

منبع این منطق: همان جدول تصمیم در `فرم-برداشت-نیاز-طراحی-سایت.md` بخش ۲. این تابع باید در `packages/aatilis/*` (یا مستقیم در route ثبت brief) به‌عنوان یک تابع خالص (`resolveMultivendorTier(brief): MultivendorTier`) پیاده شود، نه در UI — چون هم AI و هم پنل ادمین باید همان نتیجه را ببینند.

اگر `multivendorTier` چیزی جز `DOKAN_LITE` شد، UI باید صریح نشان دهد: «این پروژه خارج از پلن‌های استاندارد است — قیمت‌گذاری موردی لازم دارد» (طبق `لیست-قیمت.md` در `aatilis_ops`)، و وضعیت brief به‌جای مسیر خودکار AI، به صف بررسی دستی (`REVIEWED` توسط ادمین) می‌رود.

## مصرف‌کننده‌ها — دو مسیر، یک داده

| مصرف‌کننده | چه زمانی | چه کاری با brief می‌کند |
|---|---|---|
| **لایه‌ی AI (فاز ۲، UZ-14)** | `siteType != STORE_MULTIVENDOR` و همه‌ی تصمیم‌های حساس ساده‌اند | brief را به prompt تبدیل می‌کند، ساختار/محتوا را روی وردپرس واقعی اعمال می‌کند |
| **آتیلیس/Saeed (ساخت دستی)** | `multivendorTier != DOKAN_LITE`، یا هر پروژه‌ی سفارشی خارج از قابلیت فعلی AI (فاز ۵ / مسیر کدنویسی اختصاصی، یا فروشگاه چندفروشندگی) | brief را در یک صفحه‌ی ادمین (`dashboard/site-briefs` در `aatilis-panel`) می‌بیند؛ همان اطلاعاتی که الان از پیام ایتا می‌خواند، اینجا ساخت‌یافته می‌آید |

هیچ‌کدام از این دو مسیر امروز پیاده نشده‌اند (فاز ۲ و فاز ۵ هنوز شروع نشده‌اند) — این سند فقط تضمین می‌کند وقتی نوبتشان رسید، هر دو از یک منبع داده‌ی یکسان تغذیه می‌شوند، نه دو فرم جدا.

## UI — گسترش UZ-07 گام ۲

فرم کامل (۱۰ بخش) برای یک گام تک‌صفحه‌ای/موبایل زیاد است. پیشنهاد: گام ۲ خودش به‌صورت **چند-مرحله‌ای داخلی** (Stepper موجود در `@atlas/ui` — نمونه در `apps/etebar/app/dashboard/credits/_components/credit-form.tsx`) پیاده شود:

- صفحه ۱ — نوع سایت (+ سوال‌های چندفروشندگی فقط اگر انتخاب شد)
- صفحه ۲ — محصولات، پرداخت و ارسال (فقط اگر `siteType != INFO`)
- صفحه ۳ — برند و طراحی (فیلد لینک رفرنس با امکان افزودن ۲-۳ ردیف — مهم‌ترین فیلد فرم، در UI هم برجسته باشد)
- صفحه ۴ — محتوا، دامنه، ارتباطات
- صفحه ۵ — بودجه/پلن/مهلت + تماس

هر صفحه باید بتواند `DRAFT` ذخیره شود (کاربر می‌تواند بعداً برگردد) — `status` روی `SUBMITTED` فقط بعد از صفحه‌ی آخر می‌رود.

## چک‌لیست پیش از پیاده‌سازی واقعی

- [ ] این سند را با محتوای به‌روز `فرم-برداشت-نیاز-طراحی-سایت.md` سینک نگه دار — اگر سوالی در آن فایل اضافه/حذف شد، فیلد متناظر اینجا هم به‌روز شود
- [ ] تصمیم بگیر UI چندمرحله‌ای دقیقاً کجای قیف `onboarding-uzify` بنشیند (همان گام ۲ فعلی UZ-07، یا گام جدا بعد از ثبت‌نام در پنل — چون فرم به این بزرگی شاید بهتر باشد بعد از ثبت‌نام در `aatilis-panel` پر شود، نه قبلش در `onboarding-uzify` که عمداً DB ندارد)
- [ ] `resolveMultivendorTier` را با تست واحد پوشش بده — این تنها بخش فرم با منطق شرطی است
- [ ] صفحه‌ی ادمین `dashboard/site-briefs` در `aatilis-panel` برای مصرف دستی (لیست brief های `REVIEWED`/در انتظار بررسی)
