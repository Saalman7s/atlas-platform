# فیچر سهامداران (Shareholder / سهام تعاونی)

**تاریخ ایجاد**: 1405/04/18
**وضعیت**: نسخه‌ی اول پیاده‌سازی شد (۱۴۰۵/۰۴/۱۸)؛ **دفتر سهامداران و شماره‌گذاری (فاز R1+R2) در ۱۴۰۵/۰۶/۲۴–۲۵ تکمیل شد**
**اولویت**: بالا (درخواست مستقیم کاربر)

> **به‌روزرسانی ۱۴۰۵/۰۶/۲۵ — دفتر سهامداران، شماره‌گذاری، تأیید مدیر، خروجی اتاق تعاون:**
> قواعد خرید این سند (بخش ۴، «سقف مطلق ۲۰ سهم») دیگر کامل نیست — از این پس:
> - **مقدار خرید اجباراً دقیقاً برابر `requiredPurchaseQuantity` است** (نه «تا سقف»)؛ سرور مقدار دیگری را رد می‌کند.
> - سهامدار **جدید** (بدون `Share.membershipNumber`) بعد از پرداخت موفق وارد `AWAITING_APPROVAL` می‌شود و فقط بعد از **تأیید مدیر** شمارهٔ عضویت پنج‌رقمی (`max+1`) می‌گیرد و به موجودی اضافه می‌شود؛ سهامدار قدیمی (شماره‌دار) بلافاصله بعد از پرداخت اعمال می‌شود.
> - خرید جدید تا **ثبت بازگشت وجه** یک خرید ردشده بسته می‌ماند.
> - پنل مدیر (`/dashboard/shares`) به ۵ تب تبدیل شد: سهامداران، در انتظار تأیید، بازگشت وجه، نیازمند اصلاح، استعلام دسته‌ای؛ + دکمهٔ «خروجی اتاق تعاون» (اکسل سه‌برگه با قالب فایل مرجع تعاونی).
> - جزئیات کامل (مدل داده، قواعد، پنل مدیر، خروجی، ۱۲ سناریوی تست‌شده): **[`SHAREHOLDER_REGISTER.md`](./SHAREHOLDER_REGISTER.md)** — این سند برای همیشه مرجع اصلی «قواعد خرید سهم» و «دفتر سهامداران» است؛ بخش‌های ۴ و ۹ زیر را با آن سند جایگزین بخوانید.

> **به‌روزرسانی ۱۴۰۵/۰۶/۲۴ — گیت احراز هویت/لیست کارکنان روی خرید سهم:** خرید سهم (هم دکمهٔ
> `POST /api/shares/purchase` هم نمایش دکمه در `GET /api/shares/me`) از این پس یک گیت اضافه دارد،
> **قبل از** فرمول سقف بخش ۴ — منبع واحد: `getShareEligibility()` در
> `apps/etebar/lib/personnel/share-eligibility.ts`، به همان ترتیب چک می‌شود:
> 1. **لیست کارکنان** (پشت تنظیم `roster_enforce_share_purchase`) — `rosterStatus !== 'LISTED'` →
>    `NOT_IN_LATEST_ROSTER` (بازنشسته یا حذف‌شده از آخرین لیست، سهام قبلی‌اش دست نمی‌خورد، فقط
>    خرید جدید بسته می‌شود)؛ `attendanceStatus === 'ABSENT'` → `ABSENT` («مأمور» آزاد است).
> 2. **تکمیل پروفایل** (فرم عضویت تعاونی) — ناقص → `PROFILE_INCOMPLETE`.
> 3. **احراز هویت** (پشت تنظیم `identity_mode_share_purchase`) — `identityReviewStatus ===
>    'NEEDS_REVIEW'` → `IDENTITY_NEEDS_REVIEW`؛ در حالت `enforce` snapshot ناهم‌خوان (کد
>    ملی/تاریخ تولد/موبایل با آخرین احراز فرق دارد یا اصلاً احراز نشده) → `IDENTITY_UNVERIFIED`.
>
> کارت خرید در `/dashboard/my-shares` برای هر دلیل پیام فارسی مخصوص نشان می‌دهد (از جمله دکمهٔ
> «استعلام» مستقیم در همان‌جا برای `IDENTITY_UNVERIFIED`). جزئیات کامل، ماتریس ترتیب دلایل و
> ۲۲ سناریوی تست‌شده: [`IDENTITY_VERIFICATION.md`](./IDENTITY_VERIFICATION.md) §۶.۳ و §۸.۴.
>
> **به‌روزرسانی پیاده‌سازی:**
> - مدل‌های `Share`/`SharePurchase` + migration دستی (schema-engine در sandbox قابل استفاده نبود، SQL دستی اجرا و در `_prisma_migrations` ثبت شد).
> - کلاینت زیبال: `apps/etebar/lib/zibal.ts` — پورت‌شده مستقیم از الگوی واقعی `~/projects/shaback/backend/app/api/payments.py` (تأیید شد: مبلغ زیبال به **ریال** است، `trackId` = authority، verify همیشه سمت سرور).
> - API: `POST /api/shares/purchase` (شروع خرید)، `GET /api/shares/payment-callback` (verify + بروزرسانی)، `GET /api/shares/me` (پرسنل)، `GET /api/shares` + `PATCH /api/shares/[personnelId]` (مدیر).
> - UI: `/dashboard/my-shares` (پرسنل — نمایش موجودی، خرید، تاریخچه)، `/dashboard/shares` (مدیر — لیست + افزودن سهامدار جدید + ویرایش دستی).
> - **هنوز placeholder/باز:** گزارش سود (بخش ۸ همچنان بدون فرمول مشخص)، قبض/رسید قابل چاپ، تست با merchant واقعی زیبال (فقط الگوی کد تأیید شد، پرداخت واقعی در این sandbox قابل تست نبود چون کلید ETEBAR_ZIBAL_MERCHANT واقعی وجود نداره).
> - **۱۴۰۵/۰۴/۲۲ — تصمیم هیئت‌مدیره:** فرمول «ضربدر ۲» جایگزین شد با یک اسکریپت یک‌باره (سود سهام) + سقف مطلق ۲۰ سهم برای همه + کارمزد صدور ۵۰ هزار تومان به هر خرید. جزئیات در بخش ۴ به‌روزشده.

---

## 1. خلاصه اجرایی

پرسنلی که عضو تعاونی هستند (`Personnel.isCooperativeMember === true`) باید بتوانند از داشبورد اختصاصی خودشان:
- تعداد سهام فعلی خود را ببینند.
- سهام جدید بخرند (طبق فرمول سقف مجاز خرید، پایین‌تر توضیح داده شده).
- از طریق درگاه پرداخت آنلاین (Zibal) پرداخت کنند.
- گزارش سهام و سود خود را ببینند.
- قبض/رسید سهام دریافت کنند.

مدیر تعاونی هم باید بتواند تعداد سهام هر فرد را مستقیم ویرایش کند (مثلاً برای اصلاح دستی یا سهام تخصیص‌یافته‌ی اولیه بدون خرید آنلاین).

این فیچر **کاملاً جدید** است — هیچ مدل، صفحه، یا اتصال درگاه پرداختی در کدبیس فعلی برای آن وجود ندارد (تأیید شده با بررسی کامل کد).

---

## 2. پیش‌نیاز: داشبورد اختصاصی پرسنل

فیچر سهام روی یک داشبورد پرسنل سوار می‌شود که هنوز وجود ندارد — پس این فیچر دو بخش دارد:

1. **داشبورد پایه‌ی پرسنل** (`/dashboard` برای نقش `PERSONNEL`، صفحه‌ی خانه‌ی اختصاصی بعد از لاگین) — در حال حاضر پرسنل فقط به `/dashboard/purchase-requests` دسترسی دارند؛ باید یک صفحه‌ی خانه‌ی شخصی اضافه بشه که خلاصه‌ی اعتبار/اقساط/سهام او را نشان دهد.
2. **بخش سهام** درون همون داشبورد.

---

## 3. مدل داده (پیشنهادی)

```prisma
model Share {
  id             String   @id @default(uuid())
  organizationId String
  personnelId    String   @unique  // هر پرسنل یک رکورد سهام دارد (تجمیع تعداد سهام)
  quantity       Int      @default(0)  // تعداد سهام فعلی (بعد از تایید همه‌ی خریدها)
  updatedAt      DateTime @updatedAt
  createdAt      DateTime @default(now())

  organization   Organization       @relation(fields: [organizationId], references: [id])
  personnel      Personnel          @relation(fields: [personnelId], references: [id])
  purchases      SharePurchase[]

  @@index([organizationId])
}

model SharePurchase {
  id              String              @id @default(uuid())
  shareId         String
  quantity        Int                 // تعداد سهم خریداری‌شده در این تراکنش
  unitPrice       Decimal             @db.Decimal(15, 0)  // قیمت هر سهم در زمان خرید (برای تاریخچه، حتی اگر بعداً تغییر کند)
  totalAmount     Decimal             @db.Decimal(15, 0)  // quantity * unitPrice
  status          SharePurchaseStatus @default(PENDING)   // PENDING → PAID / FAILED / CANCELLED
  paymentMethod   String              @default("ZIBAL")   // برای آینده اگر درگاه دیگری اضافه شد
  trackId         String?             @unique             // trackId زیبال (بعد از request)
  refNumber       String?                                  // شماره‌ی مرجع تراکنش زیبال (بعد از verify موفق)
  paidAt          DateTime?
  createdAt       DateTime            @default(now())

  share           Share               @relation(fields: [shareId], references: [id])

  @@index([status])
  @@index([trackId])
}

enum SharePurchaseStatus {
  PENDING
  PAID
  FAILED
  CANCELLED
}
```

> این یک پیش‌نویسه — قبل از پیاده‌سازی باید نام‌گذاری فیلدها با بقیه‌ی schema (که camelCase فارسی‌محور دارد) هماهنگ بشه و migration نوشته بشه.

---

## 4. فرمول امکان خرید سهم (۱۴۰۵/۰۴/۲۲ — به‌روزرسانی طبق تصمیم هیئت‌مدیره)

فرمول قبلی «موجودی فعلی ضربدر ۲» **حذف شد**. طبق تصمیم هیئت‌مدیره، فرآیند به دو مرحله تقسیم شد:

1. **واریز سود سهام (یک‌باره):** یک اسکریپت اجرا شد (`apps/etebar/scripts/apply-share-dividend.ts`) که موجودی سهام تمام سهامداران فعلی (`quantity > 0`) را دقیقاً دو برابر کرد. برای هر نفر یک `SharePurchase` با `paymentMethod: 'DIVIDEND'` (برچسب نمایشی: «سود سهام شما تا به امروز»)، `unitPrice`/`feeAmount`/`totalAmount: 0` (چون پرداختی نیست) و `status: PAID` ثبت شد. اسکریپت idempotent است.
2. **سقف خرید پس از آن، ثابت و مطلق است:** همه‌ی پرسنل (سهامدار یا نه) اکنون می‌توانند سهام خود را حداکثر تا ۲۰ سهم برسانند — دیگر نسبت به موجودی فعلی محاسبه نمی‌شود:

```
maxPurchasableNow = max(0, 20 - currentShares)
```

پیاده‌سازی: `getMaxPurchasableShares()` در `apps/etebar/lib/utils/shares.ts`. اگر کسی از قبل ۲۰ سهم دارد، دکمه‌ی «خرید سهم» غیرفعال می‌شود (`maxPurchasable === 0`). یک بنر توضیحی درباره‌ی تصمیم هیئت‌مدیره در `share-plan-card.tsx` بالای دکمه‌ی خرید نمایش داده می‌شود.

**قیمت هر سهم:** ۱۰۰٬۰۰۰ تومان (۱٬۰۰۰٬۰۰۰ ریال) — ثابت در کد (`SHARE_UNIT_PRICE_RIAL`)، یک منبع واحد.

**کارمزد صدور سهام:** هر خرید (فقط از طریق درگاه زیبال، نه `MANUAL_ADMIN`/`DIVIDEND`) شامل ۵۰٬۰۰۰ تومان (۵۰۰٬۰۰۰ ریال) کارمزد ثابت است که به مبلغ نهایی فاکتور اضافه می‌شود — ثابت `SHARE_ISSUANCE_FEE_RIAL`، ذخیره در فیلد `SharePurchase.feeAmount` (migration `20260713120000_add_share_purchase_fee`).

---

## 5. ویرایش تعداد سهام توسط مدیر

مدیر باید بتواند مستقیم (بدون خرید/پرداخت) تعداد سهام یک پرسنل را تنظیم کند — برای تخصیص اولیه یا اصلاح دستی. این باید یک `SharePurchase` با `paymentMethod: 'MANUAL_ADMIN'` و `status: PAID` (بدون `trackId`/`refNumber`) بسازد تا در تاریخچه هم قابل ردیابی باشد، نه فقط `Share.quantity` را مستقیم overwrite کند.

---

## 6. درگاه پرداخت: Zibal

طبق تصمیم کاربر، الگوی پروژه‌ی مجزای `~/projects/shaback` (که Zibal را از قبل پیاده کرده) باید مبنا قرار بگیرد. جریان کلی Zibal (بدون وابستگی به SDK خاص، فقط REST):

1. **Request**: `POST https://gateway.zibal.ir/v1/request` با بدنه‌ی `{ merchant, amount, callbackUrl, description, orderId }` → پاسخ شامل `trackId`.
2. **Redirect**: کاربر به `https://gateway.zibal.ir/start/{trackId}` هدایت می‌شود.
3. **Callback**: زیبال کاربر را به `callbackUrl` با query params (`trackId`, `success`, `status`, `orderId`) برمی‌گرداند.
4. **Verify**: سرور باید جدا `POST https://gateway.zibal.ir/v1/verify` با `{ merchant, trackId }` بزند تا واقعاً تایید بشه (هیچ‌وقت فقط به query param callback اعتماد نکن — این بخش امنیتی حیاتیه).

جزئیات دقیق (نام env varها، مدل ذخیره‌ی تراکنش، نحوه‌ی مدیریت verify تکراری) باید از پیاده‌سازی واقعی `~/projects/shaback` (که در پروژه‌ی جدایی است، نه این مونوریپو) porting بشه. **این بخش سند باید بعد از بررسی کامل shaback تکمیل بشه** — اگر این خط هنوز اینجاست، یعنی آن بررسی هنوز کامل نشده و پیاده‌سازی باید محتاطانه و با مرجع مستقیم به کد shaback انجام بشه، نه فقط از حافظه.

**env vars پیشنهادی:**
```
ETEBAR_ZIBAL_MERCHANT=...
ETEBAR_ZIBAL_CALLBACK_URL=https://.../api/shares/payment-callback
```

---

## 7. مسیرها و API (پیشنهادی)

### 7.1 پرسنل
- `GET /dashboard/my-shares` — نمایش تعداد سهام فعلی، سقف مجاز خرید، تاریخچه‌ی خرید، دکمه‌ی «خرید سهم»
- `POST /api/shares/purchase` — ایجاد `SharePurchase` با status PENDING + درخواست به Zibal، برگرداندن URL ریدایرکت
- `GET /api/shares/payment-callback` — دریافت callback زیبال، verify سمت سرور، به‌روزرسانی status و `Share.quantity`، ریدایرکت به صفحه‌ی نتیجه
- `GET /dashboard/my-shares/receipt/[purchaseId]` — قبض/رسید قابل چاپ یک خرید موفق

### 7.2 مدیر
- `GET /dashboard/shares` — لیست همه‌ی سهامداران و تعداد سهامشان (DataGrid)
- `PATCH /api/shares/[personnelId]` — ویرایش دستی تعداد سهام (بخش ۵)
- `GET /dashboard/shares/report` — گزارش کلی سهام و سود تعاونی

---

## 8. گزارش سود

جزئیات محاسبه‌ی «سود» سهام (چه نرخی، بر چه مبنایی، دوره‌ی پرداخت سود) در درخواست اولیه‌ی کاربر مشخص نشده — این بخش نیاز به تعریف دقیق‌تر دارد قبل از پیاده‌سازی گزارش سود (برخلاف بقیه‌ی این فیچر که فرمول‌های آن مشخص شده). فعلاً این بخش به‌عنوان placeholder (صفحه‌ی خالی با پیام «به‌زودی») پیاده می‌شود تا بقیه‌ی فیچر (خرید سهم، پرداخت، گزارش تعداد سهام) بدون بلاک‌شدن جلو برود.

---

## 9. Checklist پیاده‌سازی

### Phase 1: Backend
- [x] مدل‌های `Share`/`SharePurchase` + migration
- [x] کلاینت Zibal (`lib/zibal.ts`) — پورت‌شده از الگوی shaback
- [x] `POST /api/shares/purchase`
- [x] `GET /api/shares/payment-callback` (با verify سمت سرور، نه فقط اعتماد به query param)
- [x] `PATCH /api/shares/[personnelId]` (ویرایش دستی مدیر — همین endpoint با upsert هم برای ویرایش هم برای افزودن سهامدار جدید استفاده می‌شه)
- [x] `GET /api/shares/me` (پرسنل) و `GET /api/shares` (لیست مدیر) — اضافه‌شده حین پیاده‌سازی، در طراحی اولیه نبود

### Phase 2: Frontend
- [x] `/dashboard/my-shares` (پرسنل — موجودی + خرید + تاریخچه)
- [x] `/dashboard/shares` (مدیر — لیست + افزودن سهامدار جدید + ویرایش دستی)
- [ ] `/dashboard/shares/report` (گزارش سود) — placeholder، بخش ۸ هنوز فرمول نداره
- [ ] قبض/رسید قابل چاپ
- [ ] داشبورد پایه‌ی پرسنل جداگانه (فعلاً `/dashboard/my-shares` مستقیم استفاده می‌شه، بدون یک صفحه‌ی «خانه»ی شخصی جدا)

### Phase 3: باز/نیازمند تأیید بیشتر قبل از production
- [x] فرمول خرید برای سهام صفر — با دفتر سهامداران (۱۴۰۵/۰۶/۲۴+) نهایی شد: سقف مطلق ۲۰ سهم، مقدار خرید دقیقاً `requiredPurchaseQuantity`؛ جزئیات [`SHAREHOLDER_REGISTER.md`](./SHAREHOLDER_REGISTER.md) §۴
- [ ] مکانیزم محاسبه‌ی سود (بخش ۸) — همچنان باز
- [x] تست با merchant عمومی sandbox زیبال (`merchant=zibal`) — چندین تراکنش واقعی (خرید سهامدار قدیمی، خرید سهامدار جدید) در فازهای R1 و R2 تکمیل و با `verify` سرور تأیید شد؛ merchant اختصاصی production هنوز نیاز به تنظیم قبل از استقرار دارد

---

## 10. مراجع

- الگوی درگاه پرداخت: `~/projects/shaback` (پروژه‌ی جدا، خارج از این مونوریپو)
- الگوی پکیج provider-agnostic مشابه: `packages/core/sms` (برای SMS.ir، همون الگو برای payment gateway هم قابل تکرار است اگر در آینده درگاه دوم اضافه شد)
- Schema: `packages/core/database/prisma/etebar/schema.prisma`
- فیچر مرتبط: [`PERSONNEL_SIGNUP.md`](./PERSONNEL_SIGNUP.md) (پیش‌نیاز ورود پرسنل)
- گیت خرید سهم (لیست کارکنان + احراز هویت): [`IDENTITY_VERIFICATION.md`](./IDENTITY_VERIFICATION.md) §۶.۳
