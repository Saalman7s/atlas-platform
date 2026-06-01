# تسویه مالی دوطرفه (Payroll Settlement)

## خلاصه
سیستم باید دو خروجی مالی تولید کند:
1. **لیست کسر از حقوق** → به امور مالی سازمان (مالی از حقوق کم می‌کند و به تعاونی واریز می‌کند)
2. **لیست تسویه با فروشگاه‌ها** → به تعاونی (تعاونی پول دریافتی از مالی را بین فروشگاه‌ها تقسیم می‌کند)

---

## Session 1: اصلاح ExportButton و API موجود ✅ کامل شد

**پرامپت شروع:**
```
فایل docs/etebar/todo/v2/PAYROLL_SETTLEMENT.md را بخوان و Session 1 را پیاده‌سازی کن.
```

### تسک‌ها
- [x] اصلاح `apps/etebar/app/dashboard/installments/_components/export-button.tsx`
  - تغییر URL به `/api/installments/settlement`
  - اصلاح محاسبه تاریخ جلالی با `toJalali` از `@atlas/persian-date`
  - تغییر query param از `month` به `period`
  - افزودن `&download=true`
- [x] Rename `/api/payroll-export` به `/api/installments/settlement`
  - تبدیل CSV به XLSX
  - نام فایل: `installments-settlement-{period}.xlsx`
- [x] حذف `/api/installments/export` (deprecated و استفاده نمی‌شد)
- [x] تست: دانلود Excel از صفحه اقساط

---

## Session 2: ساخت جدول SupplierSettlement و API

**پرامپت شروع:**
```
فایل docs/etebar/todo/v2/PAYROLL_SETTLEMENT.md را بخوان و Session 2 را پیاده‌سازی کن.
```

### Schema Changes
```prisma
model SupplierSettlement {
  id             String   @id @default(uuid())
  organizationId String
  supplierId     String
  period         String   // "2025-03"
  totalAmount    Decimal  @default(0) @db.Decimal(15, 0)
  itemCount      Int      @default(0)
  createdAt      DateTime @default(now())
  
  organization   Organization @relation(fields: [organizationId], references: [id])
  supplier       Supplier     @relation(fields: [supplierId], references: [id])
  
  @@unique([organizationId, supplierId, period])
  @@index([organizationId, period])
}
```

### تسک‌ها
- [ ] افزودن مدل `SupplierSettlement` به `packages/core/database/prisma/etebar/schema.prisma`
- [ ] کپی به `apps/etebar/prisma/schema.prisma`
- [ ] ساخت migration: `pnpm --filter @atlas/database db:migrate:etebar add_supplier_settlement`
- [ ] Generate client: `pnpm --filter @atlas/database db:generate:etebar`
- [ ] ساخت `/api/supplier-settlement/route.ts`:
  - GET: تجمیع اقساط per supplier برای یک period
  - Query params: `period` (required)
  - Response: `[{ supplierId, supplierName, totalAmount, itemCount, installments: [...] }]`
  - POST: ثبت لاگ تسویه در `SupplierSettlement`

---

## Session 3: صفحه مدیریت تسویه مالی

**پرامپت شروع:**
```
فایل docs/etebar/todo/v2/PAYROLL_SETTLEMENT.md را بخوان و Session 3 را پیاده‌سازی کن.
```

### تسک‌ها
- [ ] ساخت `/dashboard/settlements/page.tsx`:
  - دو تب: "کسر از حقوق" و "تسویه فروشگاه‌ها"
  - انتخاب ماه (JalaliDatePicker)
  - دکمه "مشاهده گزارش"
- [ ] تب 1: کسر از حقوق
  - جدول: ردیف، نام، کد پرسنلی، PXD، تعداد اقساط، مبلغ این ماه، مبلغ جاری، مانده
  - دکمه "دانلود Excel" → `/api/payroll-export?period=X&download=true`
  - دکمه "ثبت لاگ" → POST `/api/payroll-export`
- [ ] تب 2: تسویه فروشگاه‌ها
  - جدول: ردیف، نام فروشگاه، تعداد اقساط، مبلغ کل
  - دکمه "دانلود Excel" → `/api/supplier-settlement?period=X&download=true`
  - دکمه "ثبت لاگ" → POST `/api/supplier-settlement`
- [ ] افزودن به منوی سایدبار:
  ```typescript
  { title: "تسویه مالی", path: "/dashboard/settlements", icon: "calculator", roles: ["SUPER_ADMIN", "ADMIN"] }
  ```
- [ ] مرجع Metronic: `vendor/metronic/.../network/user-table/` (جدول با tabs)

---

## Session 4: صفحه تاریخچه تسویه‌ها

**پرامپت شروع:**
```
فایل docs/etebar/todo/v2/PAYROLL_SETTLEMENT.md را بخوان و Session 4 را پیاده‌سازی کن.
```

### تسک‌ها
- [ ] ساخت `/dashboard/settlements/history/page.tsx`:
  - دو تب: "تاریخچه کسر حقوق" و "تاریخچه تسویه فروشگاه‌ها"
  - جدول تاریخچه `PayrollExport`: period، تعداد، مبلغ کل، تاریخ export
  - جدول تاریخچه `SupplierSettlement`: period، فروشگاه، مبلغ، تاریخ
  - دکمه "دانلود مجدد" برای هر سطر
- [ ] API `/api/payroll-export/history`:
  - GET: لیست `PayrollExport` با فیلتر `organizationId`
- [ ] API `/api/supplier-settlement/history`:
  - GET: لیست `SupplierSettlement` با join به `Supplier`
- [ ] افزودن لینک به منو:
  ```typescript
  { title: "تاریخچه تسویه‌ها", path: "/dashboard/settlements/history", icon: "time" }
  ```

---

## نکات مهم

### محاسبات مالی
- **مبلغ این ماه** = `Σ monthAmount` (یک‌قسطه‌ها + باقی‌مانده رُندسازی)
- **مبلغ جاری** = `Σ installmentValue` (اقساط چندماهه)
- **مانده قابل کسر** = `Σ remainingAmount` (کل باقی‌مانده)
- **مبلغ کل برای مالی** = `monthAmount + installmentValue`

### فیلترها
- همه query ها باید `organizationId` فیلتر بشوند
- فیلتر `period`: `invoiceDate >= '2025-03-01' AND invoiceDate < '2025-04-01'`
- فیلتر `status`: `NOT IN ['CANCELLED']`

### UI
- همه تاریخ‌ها با `toJalali` نمایش داده شوند
- اعداد با `Intl.NumberFormat('fa-IR')` فرمت شوند
- دکمه‌ها: `variant="primary"` برای دانلود، `variant="outline"` برای مشاهده
- از `Badge` برای نمایش وضعیت استفاده شود

### فرمت Excel
- CSV با BOM (UTF-8): `'\uFEFF' + content`
- XLSX با کتابخانه `xlsx`: `XLSX.utils.json_to_sheet(rows)`
- نام فایل: `payroll-2025-03.csv` یا `supplier-settlement-2025-03.xlsx`

---

## چک‌لیست نهایی
- [ ] ExportButton به `/api/payroll-export` لینک می‌دهد
- [ ] تاریخ جلالی صحیح محاسبه می‌شود
- [ ] دو API جداگانه برای payroll و supplier settlement
- [ ] صفحه تسویه با دو تب
- [ ] صفحه تاریخچه با دو تب
- [ ] لینک‌ها در منوی سایدبار
- [ ] تست دانلود Excel برای هر دو نوع
- [ ] تست ثبت لاگ در دیتابیس
