# Changelog

## [Unreleased]

## 2025-05-09: Credit Allocation Process — Bulk Import Frontend

### تخصیص اعتبار — رابط کاربری ورود تجمیعی

**صفحات:**
- `/dashboard/credits/bulk-import` — صفحه آپلود فایل Excel
  - کامپوننت FileUploadZone با drag & drop
  - اعتبارسنجی فایل (نوع، حجم)
  - راهنمای استفاده در sidebar
  - دکمه آپلود و پردازش با loading state
- `/dashboard/credits/bulk-import/history` — تاریخچه imports
  - جدول DataGrid با pagination
  - نمایش وضعیت، خلاصه، تاریخ
  - لینک به صفحه جزئیات
- `/dashboard/credits/bulk-import/[id]` — جزئیات import
  - 6 کارت KPI (کل، به‌روز شده، بدون تغییر، یافت نشد، ارکان ثالث، خطاها)
  - جدول تفصیلی با فیلتر وضعیت و جستجو
  - نمایش diff اعتبار با رنگ (سبز: افزایش، قرمز: کاهش)
  - نمایش پیام خطا در صورت وجود

**کامپوننت‌ها:**
- `FileUploadZone` — آپلود فایل با drag & drop و اعتبارسنجی
- `ImportStatusBadge` — نمایش وضعیت با رنگ (PENDING, PROCESSING, COMPLETED, FAILED)
- `ImportSummaryCards` — کارت‌های KPI با آیکون و رنگ
- `CreditDiffDisplay` — نمایش تفاوت اعتبار با فرمت فارسی

**استانداردها:**
- تمام صفحات از الگوهای Metronic کپی شده‌اند (`vendor/metronic/`)
- RTL با کلاس‌های `start`/`end`
- تاریخ‌ها با `toJalaliDateTime` از `@atlas/persian-date`
- TypeScript strict mode: ✅ بدون خطا

## 2025-05-09: Credit Allocation Process — Bulk Import Backend

### تخصیص اعتبار — ورود تجمیعی (Backend)

**مسئله:**
- مالی ماهیانه فایل Excel با لیست اعتبارات به‌روز ارسال می‌کند
- نیاز به پردازش خودکار و به‌روزرسانی اعتبار پرسنل
- نیاز به گزارش تفصیلی تغییرات (updated, unchanged, not_found, third_party_skipped)

**راه‌حل:**
- مدل `CreditImport` با وضعیت‌های PENDING, PROCESSING, COMPLETED, FAILED اضافه شد
- مدل `OrganizationalUnit` برای چارت سازمانی (91 واحد) اضافه شد
- مدل `Personnel` به‌روز شد:
  - `organizationalUnitId` (ارتباط با چارت سازمانی)
  - `permanentType` (OLD_HIRE, CLAUSE_VAV, CLAUSE_DAL)
  - `employmentStatus` (ACTIVE, RETIRED)
  - `isCooperativeMember`, `workCity`, `cardNumber`
  - `EmploymentType` enum: حذف TEMPORARY/HOURLY، اضافه THIRD_PARTY
- API endpoint `POST /api/credits/bulk-import` برای آپلود و پردازش فایل Excel
- API endpoint `GET /api/credits/bulk-import` برای لیست imports
- API endpoint `GET /api/credits/bulk-import/:id` برای جزئیات import
- منطق پردازش: یافتن پرسنل با `personnelCode` + `nationalCode`, محاسبه diff, به‌روزرسانی `monthlyLimit`
- پکیج `xlsx` برای parse کردن Excel نصب شد
- لیست 20 شهر خراسان رضوی در seed اضافه شد
- چارت سازمانی 91 واحدی از CSV در seed لود می‌شود

**مستندات:**
- `docs/etebar/process/01-TAKHSISE-ETEBAR.md` (679 خط) — فرایند کامل تخصیص اعتبار

## 2025-05-14: Accounting Module — monthAmount Implementation

### مبلغ این ماه (monthAmount) در اقساط

**مسئله:** 
- فایل ارسالی به امور مالی دو ستون دارد: «مبلغ این ماه» و «مبلغ جاری»
- مبلغ این ماه شامل: خریدهای یک‌قسطه + باقی‌مانده رُندسازی اقساط چندماهه
- قبلاً فقط `installmentValue` ذخیره می‌شد و منطق تجمیع وجود نداشت

**راه‌حل:**
- فیلد `monthAmount Decimal @default(0)` به مدل `Installment` اضافه شد
- Migration `20260514000001_add_month_amount_to_installment` ساخته و اجرا شد
- utility محاسبه `calcInstallmentBreakdown()` در `apps/etebar/lib/utils/installment-calc.ts`:
  ```
  installmentValue = FLOOR(remaining / count / 1,000,000) × 1,000,000
  monthAmount = remaining - installmentValue × count
  ```
- برای خریدهای یک‌قسطه: `installmentValue=0`, `monthAmount=remaining`

**تغییرات API:**
- `POST /api/installments` — محاسبه خودکار `installmentValue` و `monthAmount` هنگام ثبت
- `POST /api/supplier-import` — محاسبه خودکار در import از فایل اکسل
- `GET /api/payroll-export` — بازنویسی کامل: تجمیع per پرسنل (نه per installment)
  - `مبلغ این ماه = Σ monthAmount`
  - `مبلغ جاری = Σ installmentValue`
  - `مانده قابل کسر = Σ remainingAmount`
  - فرمت خروجی مطابق `docs/etebar/file-samples/فایل ارسالی به امور مالی.xlsx`

**تغییرات UI:**
- صفحه detail اقساط (`/dashboard/installments/[id]`) حالا «مبلغ این ماه» نمایش می‌دهد

**مستندات:**
- بخش ۱۴ در `docs/etebar/PROJECT_CONTEXT.md` با جزئیات کامل به‌روز شد:
  - منطق رُندسازی (FLOOR نه CEIL)
  - نمونه‌های واقعی از فایل
  - قوانین تجمیع per پرسنل
  - ستون‌های فایل ارسالی به مالی

**تست:**
- منطق محاسبه با ۳ نمونه واقعی از فایل تست شد: ✅
- TypeScript typecheck: ✅
- Schema validation: ✅

**فایل‌های تغییریافته:**
```
packages/core/database/prisma/etebar/schema.prisma
packages/core/database/prisma/etebar/migrations/20260514000001_add_month_amount_to_installment/
apps/etebar/prisma/schema.prisma
apps/etebar/lib/utils/installment-calc.ts                    [NEW]
apps/etebar/app/api/installments/route.ts
apps/etebar/app/api/supplier-import/route.ts
apps/etebar/app/api/payroll-export/route.ts
apps/etebar/app/dashboard/installments/[id]/page.tsx
docs/etebar/PROJECT_CONTEXT.md
```

### T1: Introductions Module + Shared Print Core

- ماژول معرفی‌نامه در `etebar` به‌صورت end-to-end تکمیل شد: لیست، آمار، ایجاد، ویرایش، جزئیات، تغییر وضعیت و نمایش در پروفایل پرسنل.
- endpointهای `introductions` برای لیست، آمار، جزئیات، ایجاد، ویرایش، حذف و تغییر وضعیت تکمیل و به UI متصل شدند.
- hook مشترک `use-introductions.ts` و ثابت‌ها/ولیدیشن‌های status و فرم معرفی‌نامه اضافه شدند.
- فرم معرفی‌نامه از روی `CreditRequest` تاییدشده پیاده شد و از ثبت معرفی‌نامه تکراری برای یک درخواست جلوگیری می‌شود.
- صفحه جزئیات معرفی‌نامه با داده واقعی، تاریخ جلالی، وضعیت، مانده مصرف و لینک‌های مرتبط تکمیل شد.
- معرفی‌نامه‌های فعال در صفحه جزئیات پرسنل با لینک مستقیم نمایش داده می‌شوند.
- پکیج هسته‌ای `@atlas/print` برای استفاده مجدد در appهای مختلف اضافه شد.
- این پکیج شامل `PrintDocument`, `PrintSection`, `PrintButton` و util `numberToPersianWords` است.
- نسخه چاپی رسمی معرفی‌نامه در `etebar` با استفاده از `@atlas/print` پیاده شد.
- فیلد `monthlyLimitText` به مدل `Introduction` اضافه شد تا سقف ماهانه به عدد و حروف مطابق `PROJECT_CONTEXT.md` ذخیره و نمایش داده شود.
- اعتبارسنجی انجام‌شده: `pnpm --filter @atlas/database db:generate:etebar`, `pnpm install`, `cd apps/etebar && npx tsc --noEmit`

## [0.1.0] - T1: Project Scaffold

- Initialize Next.js 15 App Router project
- RTL layout with Vazirmatn font
- Auth.js v5 credentials provider stub
- Prisma schema (User, Credit models)
- Docker Compose (dev: app + postgres + redis)
- Docker Compose prod (multi-stage build)
- Docs structure (8 files)

## 2026-03-23

### MVP Backend Reset
- دیتابیس پروژه از صفر و بر اساس `PROJECT_CONTEXT.md` بازطراحی شد.
- مدل‌های اصلی `Organization`, `Personnel`, `Supplier`, `Contract`, `CreditRequest`, `Introduction`, `Installment`, `PayrollExport`, `SupplierImport` اضافه یا اصلاح شدند.
- نوع قرارداد به `FACILITATION` و `ADVERTISING` اصلاح شد و فرمول کارمزد `fixedFee + variableRate% × sales` در گزارش سود و زیان اعمال شد.
- endpointهای اصلی بک‌اند برای `organizations`, `personnel`, `suppliers`, `contracts`, `credits`, `introductions`, `installments`, `payroll-export`, `supplier-import`, `profit-loss` بازنویسی شدند.
- ماژول‌های قدیمی و ناسازگار با MVP مثل `promotions` از مسیر بک‌اند حذف شدند.
- داده seed اولیه برای سازمان پایلوت، ادمین، چند پرسنل، تأمین‌کننده و قرارداد فعال اضافه شد.
- پروژه با `pnpm exec tsc --noEmit`, `pnpm prisma db seed` و `pnpm build` با موفقیت اعتبارسنجی شد.

### Release Notes
- لاگین seed:
  - email: `admin@etebar.local`
  - password: `123456`
- دیتابیس تستی فعلی با `DATABASE_URL=postgresql://etebar:etebar@localhost:5432/etebar` بالا آمده است.
- تنها هشدار باقی‌مانده در build مربوط به CSS قدیمی و deprecation مربوط به `middleware` در Next.js است.
