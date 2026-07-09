# خلاصه پیاده‌سازی پرداخت انعطاف‌پذیر اقساط

## ✅ تغییرات انجام شده

### 1. Schema Migration
**فایل‌ها:**
- `packages/core/database/prisma/etebar/schema.prisma`
- `apps/etebar/prisma/schema.prisma`

**تغییرات:**
```prisma
model Installment {
  // ... فیلدهای قبلی
  carryOverAmount  Decimal @default(0) @db.Decimal(15, 0)  // مبلغ انتقالی
  paymentHistory   Json?                                    // تاریخچه پرداخت‌ها
}
```

**دستور اعمال:**
```bash
npx prisma db push --schema prisma/etebar/schema.prisma --accept-data-loss
pnpm db:generate:etebar
```

---

### 2. API پرداخت (apps/etebar/app/api/installments/[id]/route.ts)

**الگوریتم پیاده‌سازی شده:**

#### پرداخت کمتر (Underpayment)
```typescript
if (paidAmount < expectedAmount) {
  newCarryOver = difference  // مثبت
  newStatus = 'PARTIAL'
}
```

#### پرداخت بیشتر (Overpayment)
```typescript
if (paidAmount > expectedAmount) {
  const overpayment = paidAmount - expectedAmount
  const remainingMonths = installmentCount - currentMonth
  
  if (remainingMonths > 0) {
    // تقسیم اضافه پرداخت بر ماه‌های باقیمانده (رُند به 1M)
    const perMonthReduction = Math.floor(overpayment / remainingMonths / 1000000) * 1000000
    const totalReduction = perMonthReduction * remainingMonths
    const remainder = overpayment - totalReduction
    
    // carryOver منفی می‌شود (کسر از ماه‌های بعدی)
    newCarryOver = -(perMonthReduction + remainder)
  }
}
```

#### پرداخت دقیق
```typescript
if (paidAmount === expectedAmount) {
  newCarryOver = 0
  newStatus = 'ACTIVE'
}
```

**ویژگی‌های API:**
- ✅ افزایش خودکار `currentMonth`
- ✅ محاسبه و ذخیره `carryOverAmount`
- ✅ ثبت تاریخچه در `paymentHistory` (JSON)
- ✅ تغییر وضعیت به `PAID` وقتی `currentMonth > installmentCount`
- ✅ محاسبه تجمعی `paidAmount`

---

### 3. UI صفحه جزئیات قسط (apps/etebar/app/dashboard/installments/[id]/page.tsx)

**ویژگی‌های جدید:**

#### کارت پرداخت قسط
- نمایش مبلغ قابل پرداخت این ماه (با carryOver)
- پیام هشدار برای carryOver مثبت (مانده ماه قبل)
- پیام موفقیت برای carryOver منفی (کسر اضافه پرداخت)
- Input برای وارد کردن مبلغ دلخواه
- دکمه "ثبت پرداخت"

#### جدول تاریخچه پرداخت‌ها
- ستون‌ها: ماه، مبلغ مورد انتظار، مبلغ پرداختی، اختلاف، تاریخ
- رنگ‌بندی اختلاف:
  - زرد (warning): کمبود پرداخت
  - سبز (success): اضافه پرداخت
- تاریخ‌ها به شمسی با `toJalaliDateTime`

---

### 4. Hook به‌روزرسانی (apps/etebar/hooks/use-installments.ts)

**تغییرات:**
```typescript
// قبل
{ id, status, paidAmount, paidDate }

// بعد
{ id, status?, paidAmount? }
// اگر paidAmount وجود داشته باشد → پرداخت
// اگر status وجود داشته باشد → تغییر وضعیت
```

---

## 📊 مثال عملی

### خرید 55M با 6 قسط

**محاسبات اولیه:**
- مبلغ کل: 55,000,000 ریال
- پیش‌پرداخت: 0
- تعداد اقساط: 6
- قسط ماهیانه: 9,000,000 ریال
- ماه اول: 10,000,000 ریال (9M + 1M باقیمانده)

### سناریو: پرداخت 8M در ماه اول

**قبل از پرداخت:**
```json
{
  "currentMonth": 1,
  "carryOverAmount": 0,
  "status": "ACTIVE"
}
```

**پرداخت: 8,000,000 ریال**

**بعد از پرداخت:**
```json
{
  "currentMonth": 2,
  "carryOverAmount": 2000000,
  "status": "PARTIAL",
  "paymentHistory": [
    {
      "month": 1,
      "expectedAmount": 10000000,
      "paidAmount": 8000000,
      "difference": 2000000,
      "date": "2025-05-21T10:30:00.000Z"
    }
  ]
}
```

**ماه بعد:**
- مبلغ مورد انتظار: 9M + 2M = 11M

---

## 🧪 تست

**فایل تست:** `docs/etebar/PAYMENT_FLEXIBILITY_TEST.md`

**دستور اجرا:**
```bash
cd apps/etebar
pnpm dev
# http://localhost:3000
# admin@example.com / 123456
```

**TypeCheck:**
```bash
cd apps/etebar
npx tsc --noEmit
# ✅ بدون خطا
```

---

## 📁 فایل‌های تغییر یافته

1. `packages/core/database/prisma/etebar/schema.prisma`
2. `apps/etebar/prisma/schema.prisma`
3. `apps/etebar/app/api/installments/[id]/route.ts`
4. `apps/etebar/app/dashboard/installments/[id]/page.tsx`
5. `apps/etebar/hooks/use-installments.ts`
6. `apps/etebar/app/dashboard/installments/_components/installments-table.tsx`

---

## ✨ ویژگی‌های کلیدی

- ✅ پرداخت کمتر: مانده به ماه بعد منتقل می‌شود
- ✅ پرداخت بیشتر: اضافه پرداخت بین ماه‌های باقیمانده تقسیم می‌شود
- ✅ رُندسازی 1M ریال حفظ شده
- ✅ تاریخچه کامل پرداخت‌ها
- ✅ UI واضح و کاربرپسند
- ✅ TypeScript بدون خطا
- ✅ سازگار با الگوی موجود پروژه
