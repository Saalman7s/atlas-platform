# کمپین قیمت جشنواره

> **وضعیت: پیاده‌سازی‌شده، دادهٔ آوین بازگردانده‌نشده.** تاریخ: ۱۴۰۵/۰۶/۱۸ (2026-09-09)

---

## ۰. مسئله

بازار تخفیف فقط به شکل **درصد صحیح** داشت: `Product.discountPercent ?? Category.discountPercent`
و `discountAmount = round(percent/100 × lineTotal)` (`compute-sponsor-split.ts`). برای جشنوارهٔ
واقعی کافی نیست چون قیمت نهایی باید **رُند و جذاب** باشد. جشنوارهٔ افتتاحیهٔ آوین (راستی‌آزمایی‌شده
روی هر ۳۳ قلم) این قاعده را دارد:

```
قیمت جشنواره = ( گرد کردن به نزدیک‌ترین ۵٬۰۰۰ از (قیمت پایه × ۰٫۸) ) − ۱٬۰۰۰
```

با درصد صحیح تنها تولیدشدنی نبود — ۸۱۰٬۰۰۰ با ۲۰٪ می‌شود ۶۴۸٬۰۰۰ نه ۶۴۹٬۰۰۰. تا امروز چون
راهی نبود، قیمت جشنواره دستی در `Product.price` نوشته شده بود و **قیمت پایه گم شد**: پایان
جشنواره یعنی وارد کردن دستی ۳۴ قیمت، و فیش هیچ تخفیفی نشان نمی‌داد.

## ۱. قاعدهٔ محاسبه — `lib/pricing/campaign-price.ts`

```
raw     = basePrice × (100 − percent) ÷ 100
rounded = roundStep > 0 ? round(raw ÷ roundStep) × roundStep : raw
final   = max(0, rounded − charmDelta)
```

🔴 **`Math.round`، نه `Math.floor`.** با floor، ۸۱۰٬۰۰۰ می‌شد ۶۴۵٬۰۰۰−۱٬۰۰۰=۶۴۴٬۰۰۰ که با
تبلیغ نمی‌خواند. جدول زیر با این فرمول (percent=20, roundStep=5000, charmDelta=1000)
راستی‌آزمایی شده (تست واحد در `campaign-price.test.ts`):

| پایه | جشنواره |
|---|---|
| ۸۱۰٬۰۰۰ | ۶۴۹٬۰۰۰ |
| ۲۱۵٬۰۰۰ | ۱۶۹٬۰۰۰ |
| ۹۹٬۰۰۰ | ۷۹٬۰۰۰ |
| ۳۹٬۰۰۰ | ۲۹٬۰۰۰ |
| ۲۵٬۰۰۰ | ۱۹٬۰۰۰ |

⚠️ این با `compute-sell-price.ts` (قیمت فروش از **بهای تمام‌شده**، ضریب ۱.۶) قاطی نمی‌شود —
آن ورودیِ `Product.price` است؛ کمپین یک لایهٔ **بعدی** روی همان `price` است.

## ۲. مدل — `PriceCampaign`

```prisma
model PriceCampaign {
  id             String   @id @default(uuid())
  organizationId String
  title          String
  percent        Int
  roundStep      Int      @default(0)   // ۰ یعنی گرد نکن
  charmDelta     Int      @default(0)   // ۰ یعنی خاموش
  startsAt       DateTime
  endsAt         DateTime?              // null یعنی بی‌پایان تا خاموش‌شدن دستی
  isActive       Boolean  @default(true)
  categoryIds    String[] @default([])  // خالی یعنی همهٔ کالاها
}
```

`InvoiceItem` یک ستون جدید دارد: `discountLabel String?` — اسنپ‌شات این‌که تخفیف از کجا
آمد («جشنواره: <عنوان>» / «تخفیف کالا» / «تخفیف دسته» / `null`).

Migration: `packages/core/database/prisma/bazaar/migrations/20260909000000_price_campaigns/`.

## ۳. اولویت تخفیف

```
کمپین فعال (اگر دامنه‌اش این دسته را می‌گیرد) > تخفیف محصول (Product.discountPercent) > تخفیف دسته (Category.discountPercent)
```

پیاده‌سازی: `resolveEffectiveDiscount` در `lib/pricing/resolve-effective-discount.ts`. بدون
هیچ کمپین فعالی، این تابع دقیقاً همان `resolveItemDiscountPercent` قدیم را برمی‌گرداند —
رفتار تعاونی (`Category.discountPercent=۲۰` روی لوازم‌التحریر) دست‌نخورده می‌ماند (تست
قفل‌کننده در `resolve-effective-discount.test.ts`).

**چند کمپین هم‌زمان فعال** یک حالت نادر است، نه عادی؛ قاعدهٔ قطعی برای آن:
کمپین محدود به دسته (دامنهٔ مشخص‌تر) بر کمپین عمومی برتری دارد، در تساوی تازه‌ترین
(`createdAt`) برنده است — `pickMatchingCampaign`.

### درصد اعشاری از منبع «کمپین»

منبع کمپین `effectivePercent` اعشاری برمی‌گرداند (نسبت دقیق `discountPerUnit/unitPrice`،
نه یک عدد صحیح تایپ‌شده) تا خط لولهٔ موجود درصدی (`computeCategoryDiscount` در
`compute-sponsor-split.ts` — هم پیش‌نمایش سبد سمت کلاینت، هم ثبت فاکتور سمت سرور) بدون
تغییر همان عدد دقیق را بدهد. ریاضی: چون `discountPerUnit` و `qty` هر دو صحیح‌اند،
`round(effectivePercent/100 × lineTotal)` همیشه به‌طور دقیق `discountPerUnit × qty`
می‌رسد — خطای اعشاری double در این بازهٔ اعداد (تومان) هرگز روی `round()` اثر نمی‌گذارد.

## ۴. جاهایی که وصل شده

سرور (منبع حقیقت مبلغی):
- `app/api/invoices/route.ts` — ثبت فاکتور
- `app/api/invoices/autosave/route.ts` — ذخیرهٔ خودکار سبد

سرور (فقط پیش‌نمایش — همان تابع، منبع حقیقت جای دیگر است):
- `app/api/invoices/lookup/route.ts` — اسکن بارکد در POS
- `app/api/pos/product-search/route.ts` — جست‌وجوی دستی کالا در POS

نمایش:
- `app/(protected)/invoices/[id]/receipt/receipt-content.tsx` — فیش، برچسب کنار تخفیف هر قلم

مدیریت (فقط ADMIN/SUPER_ADMIN):
- `app/(protected)/price-campaigns/` — صفحه + فرم + فهرست
- `app/api/price-campaigns/route.ts` و `[id]/route.ts` — CRUD، `requireAdmin`

## ۵. تله‌ها

- **اسنپ‌شات:** `InvoiceItem.discountAmount`/`discountLabel` در لحظهٔ فروش کپی می‌شوند.
  پایان/ویرایش/حذف کمپین فاکتورهای گذشته را عوض نمی‌کند.
- **کمپین منقضی:** مقایسه با «الان» همیشه سمت سرور (`resolveEffectiveDiscount({ now })`)،
  نه کلاینت — ساعت دستکاری‌شدهٔ کلاینت نمی‌تواند کمپین تمام‌شده را فعال نگه دارد.
- `organizationId` هرگز از بدنهٔ درخواست خوانده نمی‌شود — همیشه `requireOrgId`/`getOrgFilter`.
- ساخت/ویرایش/حذف کمپین فقط `ADMIN`/`SUPER_ADMIN` (`requireAdmin` روی هر سه متد API)؛
  اعمالش در فروش (`resolveEffectiveDiscount` از داخل مسیرهای فاکتور) برای `OPERATOR` هم کار
  می‌کند — آن مسیرها اصلاً به `/api/price-campaigns` سر نمی‌زنند.
- `productPrice` صفر/خالی ⟹ منبع کمپین رد می‌شود (تقسیم بر صفر) و به محصول/دسته برمی‌گردد.
- گرد کردن مانده‌دار (چند‌شریکی) بی‌ربط به این فیچر است — `lib/money/allocate.ts`.

## ۶. دادهٔ آوین — بازگرداندن قیمت پایه

اسکریپت آماده، **اجرا نشده**:
`packages/core/database/prisma/bazaar/scripts/restore-aaween-avin-base-prices.ts`

```bash
# ۱. DRY RUN — فقط چاپ می‌کند
BAZAAR_DATABASE_URL=... TENANT_SLUG=aaween \
  pnpm --filter @atlas/database db:restore-aaween-avin-prices:bazaar

# ۲. اگر خروجی درست بود — نوشتن واقعی
BAZAAR_DATABASE_URL=... TENANT_SLUG=aaween APPLY=1 \
  pnpm --filter @atlas/database db:restore-aaween-avin-prices:bazaar
```

پیش‌نیاز: کمپین «جشنوارهٔ افتتاحیه» (percent=20, roundStep=5000, charmDelta=1000) از
`/price-campaigns` ساخته شده باشد — وگرنه بعد از بازگرداندن قیمت پایه، مشتری قیمت
**گران‌تر** (پایه، بدون تخفیف) می‌بیند تا کمپین ساخته شود.

«کلوچه قندی دوقلو» (۱۹٬۰۰۰) عمداً در اسکریپت نیست — قیمت پایه‌اش معلوم نیست.

## ۷. تست‌ها

- `lib/pricing/campaign-price.test.ts` — قاعدهٔ رُند+جذاب روی ۵ ردیف جدول + `roundStep=0`/`charmDelta=0` + guard صفر/منفی
- `lib/pricing/resolve-effective-discount.test.ts` — اولویت، انقضا، دامنهٔ دسته، تست قفل‌کنندهٔ تعاونی
