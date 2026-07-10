# فیچر سهامداران (Shareholder / سهام تعاونی)

**تاریخ ایجاد**: 1405/04/18
**وضعیت**: نسخه‌ی اول پیاده‌سازی شد (۱۴۰۵/۰۴/۱۸، همون روز)
**اولویت**: بالا (درخواست مستقیم کاربر)

> **به‌روزرسانی پیاده‌سازی:**
> - مدل‌های `Share`/`SharePurchase` + migration دستی (schema-engine در sandbox قابل استفاده نبود، SQL دستی اجرا و در `_prisma_migrations` ثبت شد).
> - کلاینت زیبال: `apps/etebar/lib/zibal.ts` — پورت‌شده مستقیم از الگوی واقعی `~/projects/shaback/backend/app/api/payments.py` (تأیید شد: مبلغ زیبال به **ریال** است، `trackId` = authority، verify همیشه سمت سرور).
> - API: `POST /api/shares/purchase` (شروع خرید)، `GET /api/shares/payment-callback` (verify + بروزرسانی)، `GET /api/shares/me` (پرسنل)، `GET /api/shares` + `PATCH /api/shares/[personnelId]` (مدیر).
> - UI: `/dashboard/my-shares` (پرسنل — نمایش موجودی، خرید، تاریخچه)، `/dashboard/shares` (مدیر — لیست + افزودن سهامدار جدید + ویرایش دستی).
> - **هنوز placeholder/باز:** گزارش سود (بخش ۸ همچنان بدون فرمول مشخص)، قبض/رسید قابل چاپ، تست با merchant واقعی زیبال (فقط الگوی کد تأیید شد، پرداخت واقعی در این sandbox قابل تست نبود چون کلید ETEBAR_ZIBAL_MERCHANT واقعی وجود نداره). فرمول سهام صفر (بخش ۴) هنوز فرض بدون تأیید نهایی کاربره.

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

## 4. فرمول امکان خرید سهم

طبق گفته‌ی کاربر:

> «سهام‌های موجود هر فرد ضربدر ۲، مانده تا ۲۰ سهم امکان خرید دارد.»

تفسیر: هر فرد حداکثر مجاز است سهامی بخرد که مجموع سهامش (فعلی + جدید) به `min(ownedShares * 2, 20)` برسد. یعنی:

```
maxAllowedTotal = min(currentShares * 2, 20)
maxPurchasableNow = maxAllowedTotal - currentShares
```

مثال‌ها:
- فرد با ۰ سهم فعلی: `min(0, 20) = 0` → **نمی‌تواند سهم بخرد** (این حالت برای فرد بدون سهم اولیه مشکل‌ساز است — نیاز به تأیید کاربر قبل از پیاده‌سازی نهایی: احتمالاً باید یک کف حداقلی مثل «حداقل ۱ سهم اولیه با تخصیص مدیر» وجود داشته باشد، چون فرمول ضربدر ۲ برای صفر همیشه صفر می‌ماند.)
- فرد با ۵ سهم: `min(10, 20) = 10` → می‌تواند تا ۵ سهم دیگر بخرد (مجموع ۱۰).
- فرد با ۱۲ سهم: `min(24, 20) = 20` → می‌تواند تا ۸ سهم دیگر بخرد (مجموع ۲۰، سقف مطلق).

**⚠️ نکته‌ی باز:** فرمول برای سهام صفر تناقض داره (صفر ضربدر هر عددی صفر است). فرض کار: تخصیص سهام اولیه (حداقل یک سهم) توسط مدیر انجام می‌شود (بخش ۵ پایین‌تر)، و این فرمول فقط برای خریدهای بعدی اعمال می‌شود. این فرض باید توسط کاربر قبل از قطعی‌شدن رفتار تولید تأیید شود؛ فعلاً پیاده‌سازی بر همین فرض پیش می‌رود.

**قیمت هر سهم:** ۱۰۰٬۰۰۰ تومان (۱٬۰۰۰٬۰۰۰ ریال) — به‌صورت ثابت در کد (`SHARE_UNIT_PRICE`)، نه به‌صورت hardcode در چند جا؛ یک منبع واحد.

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
- [ ] فرمول خرید برای سهام صفر (بخش ۴، فرض فعلی: تخصیص اولیه‌ی دستی لازم است) — هنوز تأیید نهایی کاربر رو نداره
- [ ] مکانیزم محاسبه‌ی سود (بخش ۸)
- [ ] تست کامل با merchant واقعی Zibal — کد بر اساس الگوی تأییدشده‌ی shaback نوشته شده ولی **هیچ تراکنش واقعی در این sandbox تست نشده** (نیاز به `ETEBAR_ZIBAL_MERCHANT` واقعی و دسترسی شبکه به `gateway.zibal.ir`)

---

## 10. مراجع

- الگوی درگاه پرداخت: `~/projects/shaback` (پروژه‌ی جدا، خارج از این مونوریپو)
- الگوی پکیج provider-agnostic مشابه: `packages/core/sms` (برای SMS.ir، همون الگو برای payment gateway هم قابل تکرار است اگر در آینده درگاه دوم اضافه شد)
- Schema: `packages/core/database/prisma/etebar/schema.prisma`
- فیچر مرتبط: [`PERSONNEL_SIGNUP.md`](./PERSONNEL_SIGNUP.md) (پیش‌نیاز ورود پرسنل)
