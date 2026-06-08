# مشکل ثبت سود در سیستم اعتبار

**تاریخ شناسایی:** 1405/03/18  
**وضعیت:** 🔴 بحرانی — سود در دیتابیس ثبت نمی‌شود  
**تاثیر:** گزارش سود و زیان نادرست است

---

## خلاصه مشکل

سیستم دارای **دو منبع سود** است که هیچکدام در دیتابیس ثبت نمی‌شوند:

1. **`serviceFee`**: کارمزد پرسنل (ماه اول قسط)
2. **کارمزد فروشگاه**: `totalAmount × supplier.commissionRate` (ماه اول قسط)

### فرآیند فعلی (نادرست)
```
پرداخت قسط → آپدیت Installment.status → پایان
                  ❌ سود ثبت نمی‌شود
```

### فرآیند صحیح (مورد نیاز)
```
پرداخت قسط (ماه 1) → آپدیت Installment → ثبت Revenue (serviceFee)
                                          → ثبت Revenue (supplierCommission)
```

---

## مشکلات شناسایی‌شده

### 1. نبود مدل Revenue در Prisma
**مسیر:** `packages/core/database/prisma/etebar/schema.prisma`

- فقط مدل `Expense` برای هزینه‌ها وجود دارد
- هیچ جدولی برای ثبت درآمد (Revenue) نیست
- گزارش Profit-Loss از `Contract` محاسبه می‌کند (نادرست)

### 2. API پرداخت قسط سود را ثبت نمی‌کند
**مسیر:** `apps/etebar/app/api/installments/[id]/route.ts`

```typescript
// PATCH handler - خط 93 تا 172
// ✅ currentMonth آپدیت می‌شود
// ✅ carryOverAmount محاسبه می‌شود
// ✅ paymentHistory ثبت می‌شود
// ❌ serviceFee به عنوان سود ثبت نمی‌شود
// ❌ supplierCommission محاسبه نمی‌شود
```

### 3. محاسبه نادرست در صفحه Profit-Loss
**مسیر:** `apps/etebar/app/dashboard/profit-loss/page.tsx`

```typescript
// خط 60-63 — منطق فعلی (نادرست):
const revenue = contracts.reduce((s, c) => {
  return s + Number(c.fixedFee ?? 0) + 
         Number(c.advertisingFee ?? 0) + 
         (paidTotal * Number(c.variableRate ?? 0)) / 100
}, 0)
```

**مشکل:**
- سود از `Contract` گرفته می‌شود (فیلدهای fixedFee, advertisingFee)
- `serviceFee` و کارمزد فروشگاه‌ها نادیده گرفته می‌شوند

### 4. API تسویه فروشگاه کارمزد را ثبت نمی‌کند
**مسیر:** `apps/etebar/app/api/supplier-settlement/route.ts`

```typescript
// خط 82 — کارمزد محاسبه می‌شود:
const supplierCommission = Math.floor(Number(item.totalAmount) * commissionRate)

// ❌ این مبلغ فقط در Excel export می‌رود
// ❌ در دیتابیس به عنوان سود ثبت نمی‌شود
```

---

## راه‌حل: 4 مرحله

### مرحله 1: اضافه کردن مدل Revenue

**فایل:** `packages/core/database/prisma/etebar/schema.prisma`

```prisma
enum RevenueSource {
  SERVICE_FEE          // کارمزد پرسنل (ماه اول)
  SUPPLIER_COMMISSION  // کارمزد فروشگاه (ماه اول)
  OTHER                // درآمدهای متفرقه
}

model Revenue {
  id             String        @id @default(uuid())
  organizationId String
  installmentId  String?       // nullable برای درآمدهای غیرقسطی
  source         RevenueSource
  amount         Decimal       @db.Decimal(15, 0)
  description    String?
  recordedAt     DateTime      @default(now())
  createdAt      DateTime      @default(now())

  organization   Organization  @relation(fields: [organizationId], references: [id])
  installment    Installment?  @relation(fields: [installmentId], references: [id])

  @@index([organizationId])
  @@index([installmentId])
  @@index([source])
  @@index([recordedAt])
}
```

**همزمان‌سازی:**
```bash
cp packages/core/database/prisma/etebar/schema.prisma apps/etebar/prisma/schema.prisma
```

**Migration SQL:** `packages/core/database/prisma/etebar/migrations/YYYYMMDDHHMMSS_add_revenue_model/migration.sql`

```sql
-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "RevenueSource" AS ENUM ('SERVICE_FEE', 'SUPPLIER_COMMISSION', 'OTHER');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "Revenue" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "installmentId" TEXT,
    "source" "RevenueSource" NOT NULL,
    "amount" DECIMAL(15,0) NOT NULL,
    "description" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Revenue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Revenue_organizationId_idx" ON "Revenue"("organizationId");
CREATE INDEX IF NOT EXISTS "Revenue_installmentId_idx" ON "Revenue"("installmentId");
CREATE INDEX IF NOT EXISTS "Revenue_source_idx" ON "Revenue"("source");
CREATE INDEX IF NOT EXISTS "Revenue_recordedAt_idx" ON "Revenue"("recordedAt");

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Revenue_organizationId_fkey') THEN
        ALTER TABLE "Revenue" ADD CONSTRAINT "Revenue_organizationId_fkey" 
        FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") 
        ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Revenue_installmentId_fkey') THEN
        ALTER TABLE "Revenue" ADD CONSTRAINT "Revenue_installmentId_fkey" 
        FOREIGN KEY ("installmentId") REFERENCES "Installment"("id") 
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
```

**اجرا:**
```bash
pnpm --filter @atlas/database db:generate:etebar
docker exec atlas-etebar-dev bash -c "cd /app/packages/core/database && \
  pnpm exec prisma migrate dev --schema prisma/etebar/schema.prisma \
  --name add_revenue_model"
```

---

### مرحله 2: اصلاح API پرداخت قسط

**فایل:** `apps/etebar/app/api/installments/[id]/route.ts`

**تغییر:** بعد از `db.installment.update()` (خط ~157)، اضافه کنید:

```typescript
// ثبت سود فقط در ماه اول
if (item.currentMonth === 1) {
  // 1. ثبت serviceFee
  await db.revenue.create({
    data: {
      organizationId: item.organizationId,
      installmentId: item.id,
      source: 'SERVICE_FEE',
      amount: item.serviceFee,
      description: `کارمزد تعاونی - فاکتور ${item.invoiceNumber}`,
    },
  })

  // 2. محاسبه و ثبت کارمزد فروشگاه
  const supplier = await db.supplier.findUnique({
    where: { id: item.supplierId },
    select: { name: true, commissionRate: true },
  })
  
  if (supplier && Number(supplier.commissionRate) > 0) {
    const supplierCommission = Math.floor(
      Number(item.totalAmount) * (Number(supplier.commissionRate) / 100)
    )
    
    await db.revenue.create({
      data: {
        organizationId: item.organizationId,
        installmentId: item.id,
        source: 'SUPPLIER_COMMISSION',
        amount: supplierCommission,
        description: `کارمزد فروشگاه ${supplier.name} - فاکتور ${item.invoiceNumber}`,
      },
    })
  }
}
```

---

### مرحله 3: اصلاح صفحه Profit-Loss

**فایل:** `apps/etebar/app/dashboard/profit-loss/page.tsx`

**تغییر:** تابع `getProfitLossData` (خط 47-66):

```typescript
async function getProfitLossData(orgId: string) {
  const [revenueAgg, expenseAgg] = await Promise.all([
    db.revenue.aggregate({
      where: { organizationId: orgId },
      _sum: { amount: true },
    }),
    db.expense.aggregate({
      where: { organizationId: orgId },
      _sum: { amount: true },
    }),
  ])

  const revenue = Number(revenueAgg._sum.amount ?? 0)
  const expenses = Number(expenseAgg._sum.amount ?? 0)

  return { revenue, expenses, net: revenue - expenses }
}
```

---

### مرحله 4: گزارش تفصیلی سود (اختیاری)

صفحه جدید برای breakdown سود به ازای هر منبع:
- سود از کارمزد پرسنل
- سود از کارمزد فروشگاه‌ها
- روند زمانی سود (نمودار)

---

**پایان سند**

---

## ✅ مرحله 5: ثبت سود از تبلیغات

### منابع درآمد تبلیغاتی

**۱. advertisingFee در Contract (قرارداد تبلیغاتی)**
- فیلد: `Contract.advertisingFee`
- زمان ثبت: هنگام فعال‌سازی قرارداد (`status: ACTIVE`)
- منبع سود: `ADVERTISING_FEE`

**۲. Promotion (کمپین تبلیغاتی)**
- فیلد: `Promotion.budget`
- زمان ثبت: هنگام تایید/فعال‌سازی (`status: ACTIVE`)
- منبع سود: `PROMOTION_REVENUE`

### پیاده‌سازی

**الف) اضافه کردن enum های جدید به RevenueSource:**

```prisma
enum RevenueSource {
  SERVICE_FEE          // کارمزد پرسنل
  SUPPLIER_COMMISSION  // کارمزد فروشگاه
  ADVERTISING_FEE      // هزینه تبلیغات قرارداد
  PROMOTION_REVENUE    // درآمد کمپین تبلیغاتی
  OTHER
}
```

**ب) API تغییر وضعیت Contract:**

مسیر: `apps/etebar/app/api/contracts/[id]/status/route.ts`

```typescript
// هنگام تغییر وضعیت به ACTIVE
if (newStatus === 'ACTIVE' && contract.advertisingFee && Number(contract.advertisingFee) > 0) {
  await db.revenue.create({
    data: {
      organizationId: contract.organizationId,
      source: 'ADVERTISING_FEE',
      amount: contract.advertisingFee,
      description: `هزینه تبلیغات قرارداد ${contract.contractNumber} با ${supplier.name}`,
    },
  })
}
```

**ج) API تغییر وضعیت Promotion:**

مسیر: `apps/etebar/app/api/promotions/[id]/status/route.ts`

```typescript
// هنگام تغییر وضعیت به ACTIVE
if (newStatus === 'ACTIVE' && promotion.budget && Number(promotion.budget) > 0) {
  await db.revenue.create({
    data: {
      organizationId: promotion.organizationId,
      source: 'PROMOTION_REVENUE',
      amount: promotion.budget,
      description: `درآمد کمپین تبلیغاتی: ${promotion.title} (${promotion.code})`,
    },
  })
}
```

### Migration

```sql
-- AlterEnum
ALTER TYPE "RevenueSource" ADD VALUE IF NOT EXISTS 'ADVERTISING_FEE';
ALTER TYPE "RevenueSource" ADD VALUE IF NOT EXISTS 'PROMOTION_REVENUE';
```

---

**نکته مهم:** 
- در مدل فعلی، `Promotion` به `Expense` ها لینک می‌شود (هزینه‌های تبلیغاتی)
- `budget` کل بودجه کمپین است که درآمد محسوب می‌شود
- `spentAmount` هزینه‌های واقعی است که از طریق `Expense` ثبت می‌شود
- سود خالص کمپین = `budget - spentAmount`

