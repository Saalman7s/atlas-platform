# نقشه پیاده‌سازی فیش حقوقی (Payroll Implementation Map)

> **هدف این فایل**: راهنمای سریع برای agent‌ها تا از پیاده‌سازی‌های موجود استفاده کنند و از ساخت مجدد جلوگیری شود.

---

## 📚 مستندات اصلی

| فایل | محتوا | زمان استفاده |
|------|-------|--------------|
| `PROJECT_CONTEXT.md` | معماری کامل، مدل‌های دیتابیس، قوانین کسب‌وکار | **همیشه ابتدای تسک بخوانید** |
| `../../core/AGENT_TEMPLATE.md` | قوانین UI و Metronic (50 خط) | **قبل از هر کار UI بخوانید** |
| `../../core/TEMPLATE.md` | راهنمای کامل Metronic (1765 خط) | مرجع عمیق UI |

---

## 🏗️ Infrastructure & Core

### ✅ Authentication System
- `lib/auth.ts` — NextAuth config برای مدیران (Admin/Operator)
- `lib/auth-personnel.ts` — JWT auth برای پرسنل (OTP-based)
- `api/auth/[...nextauth]/route.ts` — NextAuth handler
- `api/auth/otp/send/route.ts` — ارسال OTP به موبایل پرسنل
- `api/auth/otp/verify/route.ts` — تایید OTP و صدور JWT
- `api/auth/personnel/login/route.ts` — ورود پرسنل با کد ملی

### ✅ File Upload & Storage
- `lib/upload.ts` — آپلود تصویر فیش حقوقی (local storage)
- `components/image-input/` — کامپوننت آپلود تصویر با drag & drop

### ✅ Excel Import/Export
- `lib/excel-parser.ts` — پارس فایل Excel حقوق و دستمزد
- `lib/excel-exporter.ts` — صادرات داده‌های حقوقی به Excel
- `api/monthly-payroll/import/route.ts` — ورود دسته‌ای از Excel
- `api/monthly-payroll/[id]/export/route.ts` — صادرات به Excel

### ✅ SMS Integration
- `lib/sms.ts` — ارسال پیامک OTP (Kavenegar API)

### ✅ Utilities
- `lib/helpers.ts` — توابع کمکی (تبدیل تاریخ، فرمت عدد)
- `lib/constants.ts` — ثابت‌های سیستم
- `lib/db.ts` — Prisma client instance

---

## 🗂️ صفحات پیاده‌سازی شده (Implemented Pages)

### ✅ Authentication
- `app/(auth)/login/page.tsx` — ورود مدیران (email/password)
- `app/(auth)/layout.tsx` — Layout صفحات احراز هویت

### ✅ Dashboard (مدیران)
- `app/dashboard/page.tsx` — داشبورد اصلی
- `app/dashboard/layout.tsx` — Layout اصلی با sidebar و header

### ✅ پیمان‌ها (Contracts)
- `app/dashboard/contracts/page.tsx` — لیست پیمان‌ها
- `app/dashboard/contracts/new/page.tsx` — افزودن پیمان جدید
- `app/dashboard/contracts/[id]/page.tsx` — جزئیات پیمان (redirect به overview)
- `app/dashboard/contracts/[id]/layout.tsx` — Layout با tabs
- `app/dashboard/contracts/[id]/overview/page.tsx` — تب خلاصه پیمان
- `app/dashboard/contracts/[id]/personnel/page.tsx` — تب لیست پرسنل پیمان
- `app/dashboard/contracts/[id]/payslips/page.tsx` — تب فیش‌های حقوقی پیمان
- `app/dashboard/contracts/[id]/settings/page.tsx` — تب تنظیمات پیمان
- `app/dashboard/contracts/[id]/components/contract-page-menu.tsx` — منوی tabs

### ✅ پرسنل (Personnel)
- `app/dashboard/personnel/page.tsx` — لیست کل پرسنل (همه پیمان‌ها)
- `app/dashboard/personnel/new/page.tsx` — افزودن پرسنل جدید
- `app/dashboard/personnel/bulk-import/page.tsx` — ورود دسته‌ای پرسنل (صفحه آپلود)
- `app/dashboard/personnel/bulk-import/[id]/page.tsx` — تطبیق ستون‌ها و پردازش
- `app/dashboard/personnel/bulk-import/history/page.tsx` — تاریخچه ورود دسته‌ای

### ✅ حقوق ماهانه (Monthly Payroll)
- `app/dashboard/monthly-payroll/page.tsx` — لیست دوره‌های حقوقی
- `app/dashboard/monthly-payroll/[id]/page.tsx` — جزئیات دوره حقوقی (redirect به items)
- `app/dashboard/monthly-payroll/[id]/layout.tsx` — Layout با tabs
- `app/dashboard/monthly-payroll/[id]/items/page.tsx` — تب آیتم‌های حقوقی (لیست فیش‌ها)
- `app/dashboard/monthly-payroll/[id]/components/payroll-page-menu.tsx` — منوی tabs

### ✅ آیتم‌های حقوقی (Payroll Items)
- `app/dashboard/payroll-items/[id]/page.tsx` — جزئیات یک فیش حقوقی
- `app/dashboard/payroll-items/[id]/print/page.tsx` — نمایش چاپی فیش

### ✅ ابزارها (Tools)
- `app/dashboard/lookup/page.tsx` — جستجوی سریع پرسنل با کد ملی

### ✅ پورتال پرسنل (Personnel Portal)
- `app/portal/(protected)/payslips/page.tsx` — لیست فیش‌های حقوقی پرسنل
- `app/portal/(protected)/payslips/[id]/page.tsx` — مشاهده فیش حقوقی
- `app/portal/(protected)/payslips/[id]/print/page.tsx` — نمایش چاپی فیش
- `app/portal/(protected)/layout.tsx` — Layout پورتال پرسنل

---

## 🔌 API Routes پیاده‌سازی شده

### ✅ Authentication APIs
- `POST /api/auth/otp/send` — ارسال OTP به موبایل
- `POST /api/auth/otp/verify` — تایید OTP و دریافت JWT
- `POST /api/auth/personnel/login` — ورود پرسنل با کد ملی

### ✅ Contract APIs
- `GET /api/payroll-contracts` — لیست پیمان‌ها
- `POST /api/payroll-contracts` — ایجاد پیمان جدید
- `GET /api/payroll-contracts/[id]` — جزئیات پیمان
- `PATCH /api/payroll-contracts/[id]` — ویرایش پیمان
- `DELETE /api/payroll-contracts/[id]` — حذف پیمان

### ✅ Personnel APIs
- `GET /api/payroll-personnel` — لیست پرسنل (با فیلتر پیمان)
- `POST /api/payroll-personnel` — افزودن پرسنل جدید
- `GET /api/payroll-personnel/[id]` — جزئیات پرسنل
- `PATCH /api/payroll-personnel/[id]` — ویرایش پرسنل
- `DELETE /api/payroll-personnel/[id]` — حذف پرسنل
- `POST /api/personnel/bulk-import` — آپلود فایل Excel پرسنل
- `GET /api/personnel/bulk-import` — لیست تاریخچه import
- `GET /api/personnel/bulk-import/[id]` — جزئیات یک import
- `POST /api/personnel/bulk-import/[id]/process` — پردازش و ثبت پرسنل

### ✅ Monthly Payroll APIs
- `GET /api/monthly-payroll` — لیست دوره‌های حقوقی
- `POST /api/monthly-payroll` — ایجاد دوره حقوقی جدید
- `GET /api/monthly-payroll/[id]` — جزئیات دوره
- `PATCH /api/monthly-payroll/[id]` — ویرایش دوره
- `DELETE /api/monthly-payroll/[id]` — حذف دوره
- `POST /api/monthly-payroll/import` — ورود دسته‌ای از Excel
- `GET /api/monthly-payroll/[id]/export` — صادرات به Excel

### ✅ Payroll Item APIs
- `GET /api/payroll-items/[id]` — جزئیات فیش حقوقی
- `PATCH /api/payroll-items/[id]` — ویرایش فیش
- `POST /api/payroll-items/[id]/image` — آپلود تصویر فیش
- `POST /api/payroll-items/bulk-image-upload` — آپلود دسته‌ای تصویر

### ✅ Portal APIs (Personnel)
- `GET /api/portal/me` — اطلاعات پرسنل لاگین شده
- `GET /api/portal/my-payroll-items` — لیست فیش‌های پرسنل
- `GET /api/portal/payroll-items/[id]` — جزئیات فیش (فقط خود پرسنل)

### ✅ Utility APIs
- `GET /api/lookup/national-code` — جستجوی پرسنل با کد ملی
- `GET /api/health` — Health check
- `POST /api/seed-personnel` — Seed داده‌های تستی (dev only)

---

## 🎨 کامپوننت‌های UI

### ✅ Layout Components
- `components/layouts/dashboard-layout.tsx` — Layout اصلی داشبورد
- `components/layouts/header/header.tsx` — Header اصلی
- `components/layouts/header/header-user-menu.tsx` — منوی کاربر (مدیران)
- `components/layouts/header/portal-user-menu.tsx` — منوی کاربر (پرسنل)
- `components/layouts/header/theme-toggle.tsx` — تغییر تم (light/dark)
- `components/layouts/header/language-switcher.tsx` — تغییر زبان
- `components/layouts/sidebar/sidebar.tsx` — Sidebar اصلی
- `components/layouts/sidebar/sidebar-menu.tsx` — منوی sidebar (مدیران)
- `components/layouts/sidebar/portal-sidebar-menu.tsx` — منوی sidebar (پرسنل)
- `components/layouts/sidebar/sidebar-header.tsx` — Header sidebar
- `components/layouts/footer/footer.tsx` — Footer

### ✅ Common Components
- `components/common/personnel-avatar.tsx` — آواتار پرسنل
- `components/common/toolbar.tsx` — Toolbar صفحات
- `components/common/container.tsx` — Container wrapper

### ✅ Form Components
- `components/image-input/image-input.tsx` — آپلود تصویر با drag & drop
- `components/ui/` — کامپوننت‌های shadcn/ui (Button, Input, Card, Dialog, ...)

### ✅ Providers
- `components/providers/session-provider.tsx` — NextAuth SessionProvider

---

## 📊 مدل‌های دیتابیس (Prisma Schema)

### ✅ User
- مدیران سیستم (Admin, Operator)
- فیلدها: email, password, name, role, isActive

### ✅ PayrollContract
- پیمان‌های حقوقی
- فیلدها: name, contractNumber, province, city, startDate, endDate, managerUserId

### ✅ PayrollPersonnel
- پرسنل هر پیمان
- فیلدها: firstName, lastName, nationalCode, mobile, personnelCode, contractId, joinDate

### ✅ MonthlyPayroll
- دوره حقوقی ماهانه (ماه/سال)
- فیلدها: contractId, month, year, workDays, status, finalizedAt

### ✅ PayrollItem
- فیش حقوقی هر پرسنل در هر ماه
- فیلدها: monthlyPayrollId, personnelId, jobWage, seniority, baseWage, totalIncome, totalDeductions, netPay, imageUrl
- شامل تمام جزئیات حقوق: مزایا، کسورات، بن کارت، گاز کارت

### ✅ PayrollConfig
- تنظیمات و ثابت‌های حقوقی هر پیمان
- فیلدها: workerBenefitMonthly, housingBenefitMonthly, childBenefitMonthly, foodSupplementBase

### ✅ OTP
- کدهای یکبار مصرف برای ورود پرسنل
- فیلدها: nationalCode, code, expiresAt, attempts, isUsed

---

## 🎯 ویژگی‌های کلیدی پیاده‌سازی شده

### ✅ مدیریت پیمان‌ها
- ایجاد، ویرایش، حذف پیمان
- تخصیص مدیر مالی به پیمان
- مشاهده لیست پرسنل و فیش‌های هر پیمان

### ✅ مدیریت پرسنل
- افزودن پرسنل به پیمان
- ویرایش اطلاعات پرسنل
- جستجوی سریع با کد ملی

### ✅ مدیریت حقوق ماهانه
- ایجاد دوره حقوقی (ماه/سال)
- ورود دسته‌ای از Excel (پارس خودکار)
- صادرات به Excel
- مدیریت وضعیت (draft, finalized, paid)

### ✅ مدیریت فیش حقوقی
- آپلود تصویر فیش (تکی یا دسته‌ای)
- محاسبه خودکار حقوق از Excel
- نمایش جزئیات کامل فیش
- چاپ فیش

### ✅ پورتال پرسنل
- ورود با OTP پیامکی
- مشاهده لیست فیش‌های خود
- دانلود و چاپ فیش

### ✅ امنیت
- احراز هویت دو لایه (مدیران: NextAuth, پرسنل: JWT+OTP)
- محدودیت دسترسی پرسنل به فیش‌های خود
- Rate limiting برای OTP

---

## 📝 قوانین کدنویسی

### 1. قبل از شروع هر تسک
- `PROJECT_CONTEXT.md` را بخوانید (معماری، مدل‌ها، قوانین)
- این فایل (`IMPLEMENTATION_MAP.md`) را چک کنید — شاید قبلاً پیاده شده باشد

### 2. قبل از کار روی UI
- `docs/core/AGENT_TEMPLATE.md` را بخوانید (10 قانون سخت)
- از Metronic کپی کنید، بازنویسی نکنید
- هیچ‌وقت element های Metronic را حذف نکنید (فقط comment)

### 3. قبل از تغییر مدل دیتابیس
- `PROJECT_CONTEXT.md` بخش Data Models را بخوانید
- Schema canonical: `packages/core/database/prisma/payroll/schema.prisma`
- بعد از تغییر: `pnpm --filter @atlas/database db:generate:payroll`

### 4. تاریخ‌ها
- **همیشه** Jalali: `import { toJalali } from '@atlas/persian-date'`
- **هیچ‌وقت** `toLocaleDateString('fa-IR')` استفاده نکنید

### 5. فرم‌ها
- `react-hook-form` + `zod`
- تایپ `useForm<CreateValues>` با create schema (نه union type)
- هیچ‌وقت `register('field' as any)` ننویسید

### 6. Authentication
- مدیران: `getServerSession(authOptions)` از `lib/auth.ts`
- پرسنل: `verifyPersonnelToken()` از `lib/auth-personnel.ts`
- هیچ‌وقت دو سیستم auth را قاطی نکنید

---

## 🔍 جستجوی سریع

### یافتن کامپوننت مشابه
```bash
# مثال: پیدا کردن صفحات لیست
find apps/payroll/app/dashboard -name "page.tsx" -path "*/dashboard/*/page.tsx"

# مثال: پیدا کردن فرم‌های ایجاد
find apps/payroll/app/dashboard -path "*/new/page.tsx"
```

### چک کردن منوی سایدبار
```bash
cat apps/payroll/config/menu.config.tsx        # منوی مدیران
cat apps/payroll/config/portal-menu.config.tsx # منوی پرسنل
```

### چک کردن API routes
```bash
find apps/payroll/app/api -name "route.ts" | sort
```

---

## 📦 کامپوننت‌های مشترک

### UI Components (Metronic)
- مسیر: `apps/payroll/components/ui/`
- اگر کامپوننت نیست: کپی از `vendor/metronic/metronic-tailwind-react-demos/components/`

### Layout Components
- Header: `components/layouts/header/`
- Sidebar: `components/layouts/sidebar/`
- Footer: `components/layouts/footer/`

### Form Components
- ImageInput: `components/image-input/image-input.tsx`
- Form fields: `components/ui/` (shadcn/ui)

---

## 🚀 دستورات مفید

```bash
# اجرای dev server
pnpm dev:payroll

# تایپ‌چک
cd apps/payroll && npx tsc --noEmit

# Prisma generate
pnpm --filter @atlas/database db:generate:payroll

# Prisma push (dev)
pnpm --filter @atlas/database db:push:payroll

# Prisma migrate (production)
pnpm --filter @atlas/database db:migrate:payroll <migration-name>

# Seed داده‌های تستی
curl -X POST http://localhost:3003/api/seed-personnel
```

---

## 🚧 ویژگی‌های در دست توسعه

### ❌ هنوز پیاده نشده
- اعلان پیامکی هنگام بارگذاری فیش جدید
- پنل گزارش‌گیری پیشرفته (نمودارها، آمار)
- آرشیو چندساله فیش‌ها
- اپلیکیشن موبایل پرسنل
- سیستم نظرات و پیام‌رسانی
- تنظیمات پیشرفته حقوق (فرمول‌های سفارشی)

---

## 🎓 نکات مهم

### Excel Import
- فرمت Excel باید دقیقاً مطابق template باشد
- ستون‌های اجباری: کد ملی، نام، نام خانوادگی، مزد روزانه
- پارسر در `lib/excel-parser.ts` قابل سفارشی‌سازی است

### OTP System
- کد 6 رقمی با اعتبار 5 دقیقه
- حداکثر 3 تلاش برای هر OTP
- Rate limiting: حداکثر 3 درخواست در 10 دقیقه

### Image Upload
- فرمت‌های مجاز: JPG, PNG, PDF
- حداکثر حجم: 5MB
- ذخیره در: `public/uploads/payslips/`

### Payroll Calculation
- محاسبات خودکار از Excel
- فرمول‌ها در `lib/excel-parser.ts`
- قابل تنظیم از طریق `PayrollConfig`

---

**یادآوری نهایی**: این فایل فقط نقشه است. برای جزئیات کامل به `PROJECT_CONTEXT.md` مراجعه کنید.
