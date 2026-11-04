# فیش پرداختی تصویری خرید سهم

**تاریخ ایجاد:** ۱۴۰۵/۰۸/۱۲  
**وضعیت:** **پیاده‌سازی تکمیل شد** (cards ۱ تا ۱۰ + reconcile در card ۱۱)

---

## ۱. چه چیزی

برای هر خرید سهم موفق از درگاه زیبال (وضعیت `PAID` یا `AWAITING_APPROVAL`، روش پرداخت زیبال، تعداد > ۰)، سیستم یک **تصویر PNG قبض** تولید می‌کند که شامل:

- عنوان سبز «پرداخت موفق» (یا برای `AWAITING_APPROVAL` با زیرنویس خاکستری «در انتظار تأیید تعاونی»)
- مبلغ سهام + کارمزد صدور + جمع کل (هر سه به ریال فارسی)
- اطلاعات تراکنش: نام عضو، نام تعاونی، تعداد سهم، تاریخ/ساعت، شماره پیگیری زیبال، شناسهٔ تراکنش
- شماره‌ی عضویت (اگر موجود)
- ماسک کارت (فقط اگر زیبال برگردانده)

قبض از طریق روت `GET /api/shares/purchases/[id]/receipt` دانلود می‌شود.

---

## ۲. کجا دیده می‌شود

1. **لیست تراکنش‌ها** (`/dashboard/my-shares`): دکمهٔ دانلود قبض برای هر خرید موفق
2. **صفحهٔ بازگشت از درگاه زیبال** (پس از پرداخت): دکمهٔ «دانلود قبض»
3. **پنل مدیر** (`/dashboard/shares/pending-approval` و `shares-table`): دکمهٔ قبض برای `PAID` و `AWAITING_APPROVAL` (icon فقط، بدون متن)

---

## ۳. مسیر فنی

- **Route:** `apps/etebar/app/api/shares/purchases/[id]/receipt/route.ts` — بارگذاری داده (`lib/shares/receipt.ts`), تولید تصویر, خدمت PNG
- **Data loader:** `apps/etebar/lib/shares/receipt.ts` — تابع `loadReceiptData()`, احراز دسترسی، تاثیر قوانین ایجاد کردن قبض
- **Image renderer:** `apps/etebar/lib/shares/receipt-image.tsx` — کامپوننت React برای layout قبض
- **OG engine:** `packages/core/og` — کتابخانهٔ `next/og` برای سرور‌ساید rendering و `fa()` wrapper برای متن‌های فارسی (حل مسئلهٔ space حذف‌شده satori)
- **Scheduled reconcile:** `apps/etebar/lib/shares/zibal-reconcile.ts` — هر ۵ دقیقه استعلام از زیبال برای خریدهای stuck `PENDING`, عملیات در `lib/shares/finalize-purchase.ts`

---

## ۴. قاعدهٔ دسترسی

دسترسی محدود به:

- **صاحب خرید:** پرسنلی که مالک سهم است
- **یا** اپراتور: نقش در `IDENTITY_ADMIN_ROLES` و `getOrgFilter(user)` برابر `share.organizationId`

خریدی که شرایط (وضعیت، روش پرداخت، تعداد > ۰) را ندارد یا مالکیت سهم نامعلوم است:
- **۴۰۴ Not Found** (هرگز ۴۰۳ Forbidden) — تأیید وجود خرید نشود

**اطلاعات حساس:** کد ملی **هرگز** روی قبض نمایش داده نمی‌شود. شناسهٔ ایمن: `membershipNumber` (مثال: `00353`). ماسک کارت فقط اگر زیبال برگردانده.

---

## ۵. تله‌ها

### ۵.۱ مسئلهٔ satori و حذف‌شدگی space (خاموش‌کار!)

**مسئله:** satori (موتور rendering `next/og`) بین برخی جفت‌های کلمهٔ فارسی space را حذف می‌کند. مثال‌های تکرارپذیر:

```
'همراه شما'   → رندر می‌شود: «شماهمراه»   (اشتباه ✗)
'زهره شاکری'  → رندر می‌شود: «شاکریزهره»   (اشتباه ✗)
```

کلمات دیگر سالم هستند:
```
'علی شکوهی'   → رندر می‌شود: «شکوهی علی»   (درست ✓)
'مهدی شریفی'  → رندر می‌شود: «شریفی مهدی»   (درست ✓)
```

چون نام‌های واقعی اعضا از این الگو تبعیت می‌کنند (مثلاً عضو با نام موجود در کد ملی)، یک نام‌ای و نام خانوادگی بدشکل نقض می‌کند.

**حل:** جایگزینی space عادی با **`U+00A0` (NBSP — Non-Breaking Space)**. RLM (`U+200F`) و تقسیم به child‌های flex جداگانه کار نکردند.

هر رشتهٔ فارسی که در قبض ظاهر می‌شود **باید از تابع `fa()` درون کتابخانهٔ `@atlas/og`** استفاده شود:

```tsx
import { fa } from '@atlas/og'

export const MyComponent = () => (
  <div>
    {fa('همراه شما')}        // → 'همراه شما'
    {fa('مهدی شریفی')}       // → 'مهدی شریفی'
  </div>
)
```

---

### ۵.۲ satori و RTL alignment

satori به تنظیم `direction: 'rtl'` برای alignment محتوای text‌-نود احترام نمی‌گذارد. **راه‌حل:** layout را با flex و `justifyContent: 'flex-end'` انجام دهید:

```tsx
// ❌ اشتباه:
<div style={{ direction: 'rtl' }}>نام</div>

// ✓ درست:
<div style={{ display: 'flex', justifyContent: 'flex-end' }}>
  نام
</div>
```

---

### ۵.۳ Zibal reconcile — حالت `-1` منقضی

روتین `runZibalReconcile()` هر ۵ دقیقه درخواست‌های `PENDING` قدیمی را استعلام می‌کند. اگر زیبال `status = -1` برگرداند (هنوز در صفحهٔ بانک):

- اگر **کمتر از ۳۰ دقیقه** از ایجاد رکورد: دوباره تلاش کنید
- اگر **بیشتر از ۳۰ دقیقه**: نشان‌دهندهٔ timeout زیبال یا انصراف کاربر است → `FAILED` + `gatewayStatus = -1`

۳۰ دقیقه مطابق lifetime session زیبال است. حالت `FAILED` با `gatewayStatus=-1` پیام مناسب برای کاربر نشان می‌دهد.

---

### ۵.۴ ستون `gatewayStatus` و URL

پایگاه‌داده: `SharePurchase` دارای ستون `gatewayStatus` است که جواب `status` زیبال را نگاه می‌دارد (عدد).

**در URL:** کد عددی را مستقیماً بگذارید، **نه text**:

```
// ❌ اشتباه:
?gatewayStatus=FAILED

// ✓ درست:
?gatewayStatus=3
```

این مطابق طرح‌ریزی etebar بود که URL محصول باقی ماند.

---

## ۶. مراجع مرتبط

- **Card‌های پیاده‌سازی:** ۱ (core og) تا ۱۰ (مدیر) + ۱۱ (reconcile)
- **اسناد PACK:** `docs/etebar/tasks/payment-receipt/PACK.md`
- **دیتابیس:** `packages/core/database/prisma/etebar/schema.prisma` — مدل `SharePurchase`
- **شماره عضویت:** `formatMembershipNumber` درون `apps/etebar/lib/utils/shares.ts`
