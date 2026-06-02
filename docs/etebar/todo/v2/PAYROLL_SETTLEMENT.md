# تسویه مالی دوطرفه (Payroll Settlement)

## خلاصه
سیستم باید دو خروجی مالی تولید کند:
1. **لیست کسر از حقوق** → به امور مالی سازمان (مالی از حقوق کم می‌کند و به تعاونی واریز می‌کند)
2. **لیست تسویه با فروشگاه‌ها** → به تعاونی (تعاونی پول دریافتی از مالی را بین فروشگاه‌ها تقسیم می‌کند)

---

## Session 1: ExportButton با انتخاب ماه و API تسویه ✅ کامل شد

### تغییرات انجام شده

#### 1. ExportButton (`apps/etebar/app/dashboard/installments/_components/export-button.tsx`)
- Dropdown انتخاب ماه: 6 ماه گذشته تا ماه جاری
- نام‌های فارسی ماه‌ها (فروردین، اردیبهشت، ...)
- استفاده از `getJalaliYear` و `getJalaliMonth` از `@atlas/persian-date`
- فرمت period: `YYYY-MM` (مثلاً `1405-03`)
- پیش‌فرض: ماه جاری

#### 2. API تسویه (`apps/etebar/app/api/installments/settlement/route.ts`)
- **GET**: تجمیع اقساط فعال به ازای هر پرسنل
  - فیلتر: `status NOT IN ['CANCELLED']` و `remainingAmount > 0`
  - محاسبه مبلغ این ماه با `getCurrentMonthPayment(installmentValue, monthAmount, currentMonth)`
  - خروجی XLSX با ستون‌های: ردیف، نام، شماره پرسنلی، PXD، تعداد اقساط، مبلغ این ماه، مبلغ جاری، مانده، توضیحات
  - Query param: `?download=true` برای دانلود، `?raw=true` برای دیباگ
- **POST**: ثبت لاگ در `PayrollExport` (موجود بود، تغییری نکرد)

#### 3. نکات فنی
- **همه اقساط فعال** در گزارش هستند (بدون فیلتر ماه)
- `period` در query string فعلاً فقط برای نام فایل استفاده می‌شود
- محاسبه مبلغ این ماه: ماه اول = `installmentValue + monthAmount`، بقیه ماه‌ها = `installmentValue`

---

## Session 2: ساخت جدول SupplierSettlement و API ✅ کامل شد

### Schema Changes

```prisma
model SupplierSettlement {
  id             String   @id @default(uuid())
  organizationId String
  supplierId     String
  period         String   // "1405-03" (جلالی)
  totalAmount    Decimal  @default(0) @db.Decimal(15, 0)
  itemCount      Int      @default(0)
  createdAt      DateTime @default(now())
  
  organization   Organization @relation(fields: [organizationId], references: [id])
  supplier       Supplier     @relation(fields: [supplierId], references: [id])
  
  @@unique([organizationId, supplierId, period])
  @@index([organizationId, period])
}
```

### تسک‌های انجام شده ✅

1. **Schema**
   - افزودن `SupplierSettlement` به `packages/core/database/prisma/etebar/schema.prisma`
   - کپی به `apps/etebar/prisma/schema.prisma`
   - افزودن relation به `Supplier` و `Organization`

2. **Migration**
   - ✅ Schema به دیتابیس push شد با `prisma db push`
   - ✅ Prisma Client generate شد
   - ✅ خطای relation اضافی در `Personnel` برطرف شد

3. **API** ✅
   
   **`apps/etebar/app/api/supplier-settlement/route.ts`**
   - **GET**: تجمیع اقساط فعال به ازای هر فروشگاه
     - فیلتر: `status NOT IN ['CANCELLED']` و `remainingAmount > 0`
     - محاسبه: `totalAmount = Σ getCurrentMonthPayment(...)` برای هر supplier
     - خروجی JSON: `[{ supplierId, supplierName, supplierCode, totalAmount, itemCount }]`
     - Query: `?download=true` → XLSX با نام `supplier-settlement-{period}.xlsx`
   - **POST**: ثبت لاگ در `SupplierSettlement`
     - Input: `{ period: "1405-03" }`
     - محاسبه aggregate و ثبت per supplier
   
   **`apps/etebar/app/api/supplier-settlement/history/route.ts`**
   - **GET**: لیست تاریخچه تسویه‌ها با join به `Supplier`
   - مرتب‌سازی بر اساس period و createdAt

4. **TypeCheck** ✅
   - همه فایل‌ها بدون خطای TypeScript

---

## Session 3: صفحه مدیریت تسویه مالی

### تسک‌ها

1. **صفحه اصلی** (`apps/etebar/app/dashboard/settlements/page.tsx`) ❌
   - دو تب: "کسر از حقوق" و "تسویه فروشگاه‌ها"
   - Dropdown انتخاب ماه (مشابه ExportButton)
   - دکمه "مشاهده گزارش" → fetch data از API

2. **تب 1: کسر از حقوق**
   - جدول با ستون‌های: ردیف، نام، کد پرسنلی، PXD، تعداد اقساط، مبلغ این ماه، مبلغ جاری، مانده
   - دکمه "دانلود Excel" → `/api/installments/settlement?period={period}&download=true`
   - دکمه "ثبت لاگ" → POST `/api/installments/settlement` با `{ period }`

3. **تب 2: تسویه فروشگاه‌ها**
   - جدول با ستون‌های: ردیف، نام فروشگاه، کد فروشگاه، تعداد اقساط، مبلغ کل
   - دکمه "دانلود Excel" → `/api/supplier-settlement?period={period}&download=true`
   - دکمه "ثبت لاگ" → POST `/api/supplier-settlement` با `{ period }`

4. **منوی سایدبار** (`apps/etebar/config/menu.ts`) ❌
   ```typescript
   { title: "تسویه مالی", path: "/dashboard/settlements", icon: "calculator" }
   ```

5. **مرجع Metronic**: `vendor/metronic/.../network/user-table/` (جدول با tabs)

---

## Session 4: صفحه تاریخچه تسویه‌ها ❌

### تسک‌ها

1. **صفحه تاریخچه** (`apps/etebar/app/dashboard/settlements/history/page.tsx`)
   - دو تب: "تاریخچه کسر حقوق" و "تاریخچه تسویه فروشگاه‌ها"
   - جدول `PayrollExport`: period، تعداد، مبلغ کل، تاریخ، دکمه "دانلود مجدد"
   - جدول `SupplierSettlement`: period، فروشگاه، مبلغ، تاریخ، دکمه "دانلود مجدد"

2. **API تاریخچه**
   - `GET /api/installments/settlement/history` → لیست `PayrollExport`
   - `GET /api/supplier-settlement/history` → لیست `SupplierSettlement` با join `Supplier`

3. **منو**: `{ title: "تاریخچه تسویه‌ها", path: "/dashboard/settlements/history", icon: "time" }`

---

## نکات فنی

- **محاسبه مبلغ این ماه**: `getCurrentMonthPayment(installmentValue, monthAmount, currentMonth)`
- **فیلتر اقساط فعال**: `status NOT IN ['CANCELLED']` و `remainingAmount > 0`
- **فرمت period**: جلالی `YYYY-MM` (مثلاً `1405-03`)
- **فرمت Excel**: XLSX با `xlsx` library
- **نام فایل**: `installments-settlement-{period}.xlsx` و `supplier-settlement-{period}.xlsx`
- **تاریخ‌ها**: همه با `toJalali` نمایش داده شوند
- **اعداد**: با `formatNumber` از `@/lib/utils/format`
