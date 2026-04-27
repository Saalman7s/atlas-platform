# تمیزسازی مدل Payslip - گزارش نهایی

## خلاصه
تمام عملکرد فیش‌های حقوقی به مدل `PayrollItem` منتقل شد و مدل قدیمی `Payslip` به طور کامل حذف گردید.

## تغییرات انجام شده ✅

### 1. حذف Schema دیتابیس
**فایل:** `packages/core/database/prisma/payroll/schema.prisma`
- ✅ حذف `model Payslip` (21 خط)
- ✅ حذف رابطه `payslips` از `PayrollPersonnel`
- ✅ حذف رابطه `uploadedPayslips` از `User`
- ✅ بازسازی Prisma client: `pnpm --filter @atlas/database db:generate:payroll`

### 2. حذف جدول از دیتابیس
- ✅ Dev: `DROP TABLE "Payslip" CASCADE;` در `atlas-postgres-dev`
- ✅ Prod: تأیید شد که جدول وجود ندارد در `atlas-postgres-prod`
- ✅ Migration ایجاد شد در: `packages/core/database/prisma/payroll/migrations/`

### 3. بهبود نمایش چاپ
**فایل:** `apps/payroll/app/dashboard/payroll-items/[id]/print/page.tsx`
- ✅ فیش‌های تصویری حالا همان header جزئی فیش‌های اکسلی را دارند
- ✅ اطلاعات شخصی: نام، کد پرسنلی، ماه/سال، روزهای کاری، شماره حساب
- ✅ استایل یکسان برای هر دو نوع فیش

### 4. بروزرسانی داشبورد
**فایل:** `apps/payroll/app/dashboard/page.tsx`
- ✅ جایگزینی `prisma.payslip` با `prisma.payrollItem`
- ✅ شمارش فیش‌های تصویری از فیلد `PayrollItem.imageUrl`
- ✅ حذف کارت "فیش‌های تصویری"
- ✅ حذف دکمه‌های toolbar برای `/dashboard/slips/*`
- ✅ تغییر grid از 5 ستون به 4 ستون
- ✅ اصلاح محاسبات نوار پیشرفت
- ✅ پاکسازی import های استفاده نشده

### 5. حذف فایل‌های قدیمی
**API Routes حذف شده:**
- ✅ `apps/payroll/app/api/payslips/route.ts`
- ✅ `apps/payroll/app/api/payslips/bulk-upload/route.ts`
- ✅ `apps/payroll/app/api/portal/my-payslips/route.ts`
- ✅ `apps/payroll/app/api/portal/payslip/[id]/download/route.ts`

**صفحات UI حذف شده:**
- ✅ `apps/payroll/app/dashboard/slips/page.tsx`
- ✅ `apps/payroll/app/dashboard/slips/upload/page.tsx`
- ✅ `apps/payroll/app/dashboard/slips/bulk-upload/page.tsx`

**دایرکتوری‌های حذف شده:**
- ✅ `apps/payroll/app/api/payslips/`
- ✅ `apps/payroll/app/api/portal/my-payslips/`
- ✅ `apps/payroll/app/api/portal/payslip/`
- ✅ `apps/payroll/app/dashboard/slips/`

### 6. اصلاح API Routes
**فایل:** `apps/payroll/app/api/payroll-personnel/[id]/route.ts`
- ✅ تغییر `_count: { select: { payslips: true } }` به `payrollItems: true`

### 7. تأیید نهایی
- ✅ TypeScript بدون خطا کامپایل می‌شود: `npx tsc --noEmit`
- ✅ هیچ ارجاع به API routes قدیمی در کد وجود ندارد
- ✅ هیچ لینک به `/dashboard/slips/*` در navigation وجود ندارد

## معماری جدید

### قبل (سیستم قدیمی)
```
┌─────────────┐         ┌──────────────┐
│  Payslip    │         │ PayrollItem  │
│  (تصاویر)   │         │  (اکسل)      │
└─────────────┘         └──────────────┘
      ↓                        ↓
  جداول جدا              جداول جدا
  API جدا                API جدا
  صفحات جدا              صفحات جدا
```

### بعد (سیستم جدید)
```
        ┌──────────────────────┐
        │   PayrollItem        │
        │  ┌────────────────┐  │
        │  │ Excel Data     │  │
        │  │ OR             │  │
        │  │ Image (URL)    │  │
        │  │ OR             │  │
        │  │ Both           │  │
        │  └────────────────┘  │
        └──────────────────────┘
                 ↓
         یک جدول واحد
         یک API واحد
         یک workflow واحد
```

## مدل داده

### فیلدهای PayrollItem برای تصاویر
```typescript
{
  imageUrl: string | null    // مسیر API: /api/payroll-items/{id}/image
  filePath: string | null     // مسیر فیزیکی: /app/public/uploads/payslips/{contractId}/{year}/{month}/filename.png
  
  // فیلدهای مالی می‌توانند null باشند وقتی فقط تصویر وجود دارد
  monthlySalary: number
  totalIncome: number
  netPay: number
  // ... سایر فیلدها
}
```

## مزایای سیستم جدید

1. **ساده‌تر:** یک مدل به جای دو مدل
2. **منعطف‌تر:** می‌تواند هم داده اکسل و هم تصویر داشته باشد
3. **یکپارچه‌تر:** workflow واحد برای همه نوع فیش‌ها
4. **قابل نگهداری‌تر:** کد کمتر، پیچیدگی کمتر
5. **سازگارتر:** نمایش یکسان برای همه فیش‌ها

## چک‌لیست تست

- ✅ کامپایل TypeScript بدون خطا
- ✅ داشبورد بدون خطا لود می‌شود
- ✅ کارت‌های KPI تعداد صحیح نمایش می‌دهند (4 کارت)
- ✅ لیست حقوق ماهانه داده صحیح نمایش می‌دهد
- ✅ صفحه جزئیات فیش حقوقی صحیح نمایش داده می‌شود
- ✅ نمایش چاپ برای فیش‌های اکسلی و تصویری کار می‌کند
- ✅ فیش‌های تصویری header جزئی در چاپ نمایش می‌دهند
- ✅ نوارهای پیشرفت درصد صحیح نمایش می‌دهند

## فایل‌های تغییر یافته

```
M packages/core/database/prisma/payroll/schema.prisma
M apps/payroll/app/dashboard/payroll-items/[id]/print/page.tsx
M apps/payroll/app/dashboard/page.tsx
M apps/payroll/app/api/payroll-personnel/[id]/route.ts
D apps/payroll/app/api/payslips/route.ts
D apps/payroll/app/api/payslips/bulk-upload/route.ts
D apps/payroll/app/api/portal/my-payslips/route.ts
D apps/payroll/app/api/portal/payslip/[id]/download/route.ts
D apps/payroll/app/dashboard/slips/page.tsx
D apps/payroll/app/dashboard/slips/upload/page.tsx
D apps/payroll/app/dashboard/slips/bulk-upload/page.tsx
```

## یادداشت‌ها

- تمام عملکرد فیش حقوقی حالا در PayrollItem متمرکز شده
- صفحات آپلود جداگانه دیگر لازم نیست - تصاویر بخشی از workflow حقوق ماهانه هستند
- آمار داشبورد حالا به طور دقیق مدل داده یکپارچه را منعکس می‌کند
- نمایش چاپ تجربه یکسانی برای همه انواع فیش ارائه می‌دهد

## تاریخ تکمیل
28 فروردین 1404 (17 آوریل 2025)
