# MVP Plan - سامانه فیش حقوقی (Payroll System)

## وضعیت فعلی پروژه

### ✅ کارهای انجام‌شده

1. **Database Schema** — مدل‌های Prisma تعریف شده:
   - `PayrollContract` — پیمان‌های فیش حقوقی
   - `PayrollPersonnel` — پرسنل هر پیمان
   - `Payslip` — فیش‌های حقوقی
   - `OTP` — کدهای یکبارمصرف برای ورود پرسنل

2. **API Routes** — تمام endpoint های backend پیاده‌سازی شده:
   - `/api/payroll-contracts` — CRUD پیمان‌ها
   - `/api/payroll-personnel` — CRUD پرسنل
   - `/api/payslips` — آپلود تکی فیش
   - `/api/payslips/bulk-upload` — آپلود دسته‌ای
   - `/api/auth/otp/send` — ارسال OTP (با کد ملی)
   - `/api/auth/otp/verify` — تأیید OTP
   - `/api/portal/my-payslips` — دریافت فیش‌های پرسنل

3. **Dashboard Pages** — صفحات مدیریت:
   - `/dashboard` — داشبورد اصلی با KPI
   - `/dashboard/contracts` — لیست پیمان‌ها
   - `/dashboard/personnel` — لیست پرسنل
   - `/dashboard/slips` — لیست فیش‌ها
   - `/dashboard/slips/bulk-upload` — آپلود دسته‌ای

4. **Portal Pages** — پرتال پرسنل:
   - `/portal/login` — ورود با OTP (نیاز به تغییر از موبایل به کد ملی)
   - `/portal/payslips` — مشاهده فیش‌های پرسنل

5. **Libraries**:
   - `lib/sms.ts` — سرویس ارسال SMS با SMS.ir
   - `lib/auth-personnel.ts` — JWT برای احراز هویت پرسنل
   - `lib/upload.ts` — آپلود فایل به سرور

### ⚠️ مشکلات فعلی

1. **❌ خطای SettingsProvider** — `useSettings must be used within a SettingsProvider`
   - علت: `Demo1Layout` از `useSettings` استفاده می‌کند ولی `SettingsProvider` در `providers.tsx` وجود دارد
   - راه‌حل: باید layout را مثل etebar بازنویسی کرد (بدون `SettingsProvider`)

2. **❌ RTL و Dark Mode** — پیاده‌سازی ناقص
   - علت: از etebar کپی نشده، از metronic skeleton استفاده شده
   - راه‌حل: کپی کردن `ThemeProvider` و hooks مربوطه از etebar

3. **❌ Portal Login** — هنوز از `mobile` استفاده می‌کند
   - علت: API به `nationalCode` تغییر کرده ولی UI هنوز `mobile` می‌خواهد
   - راه‌حل: تغییر فیلد ورودی از موبایل به کد ملی

4. **❌ Excel Import** — پیاده‌سازی نشده
   - علت: نیاز به پارس کردن فایل اکسل و import داده‌ها
   - راه‌حل: ایجاد صفحه import با پارس اکسل

---

## فاز 1: رفع مشکلات اساسی (Critical Fixes)

### Task 1.1: رفع خطای SettingsProvider و Layout

**هدف**: حذف وابستگی به `SettingsProvider` و استفاده از layout ساده مثل etebar

**فایل‌های تغییر**:
- `apps/payroll/app/providers.tsx` — حذف `SettingsProvider`
- `apps/payroll/app/dashboard/layout.tsx` — استفاده از `DashboardLayout` ساده
- `apps/payroll/components/layouts/dashboard-layout.tsx` — ایجاد layout جدید (کپی از etebar)
- `apps/payroll/hooks/use-sidebar.ts` — کپی از etebar
- `apps/payroll/hooks/use-body-class.ts` — کپی از etebar

**مراحل**:
1. کپی کردن `use-sidebar.ts` و `use-body-class.ts` از etebar
2. ایجاد `components/layouts/dashboard-layout.tsx` (کپی از etebar)
3. حذف `SettingsProvider` از `providers.tsx`
4. حذف `providers/settings-provider.tsx`
5. حذف `components/layouts/demo1/layout.tsx`
6. تغییر `app/dashboard/layout.tsx` برای استفاده از `DashboardLayout`

**تست**: `http://localhost:3003/dashboard` باید بدون خطا لود شود

---

### Task 1.2: پیاده‌سازی RTL و Dark Mode

**هدف**: پشتیبانی کامل از RTL و حالت تاریک/روشن

**فایل‌های تغییر**:
- `apps/payroll/providers/theme-provider.tsx` — بررسی و تکمیل
- `apps/payroll/hooks/use-theme.ts` — ایجاد hook برای تغییر theme
- `apps/payroll/app/globals.css` — بررسی CSS variables

**مراحل**:
1. بررسی `ThemeProvider` فعلی
2. کپی کردن `use-theme.ts` از etebar (اگر نیاز باشد)
3. اضافه کردن toggle theme به Header
4. تست تغییر theme در تمام صفحات

**تست**: تغییر theme باید در تمام صفحات اعمال شود

---

### Task 1.3: تغییر Portal Login از Mobile به National Code

**هدف**: پرسنل با کد ملی وارد شوند (نه شماره موبایل)

**فایل‌های تغییر**:
- `apps/payroll/app/portal/login/page.tsx`

**مراحل**:
1. تغییر state از `mobile` به `nationalCode`
2. تغییر label از "شماره موبایل" به "کد ملی"
3. تغییر placeholder از "09xxxxxxxxx" به "کد ملی 10 رقمی"
4. تغییر validation از `/^09\d{9}$/` به `/^\d{10}$/`
5. تغییر API call body از `{ mobile }` به `{ nationalCode }`
6. تغییر پیام "کد به شماره X ارسال شد" به "کد به شماره موبایل ثبت‌شده ارسال شد"

**تست**: ورود با کد ملی باید کار کند و OTP به موبایل ثبت‌شده ارسال شود

---

## فاز 2: تکمیل UI و UX

### Task 2.1: صفحه ایجاد پیمان جدید

**هدف**: فرم ایجاد پیمان با تمام فیلدها

**فایل‌های جدید**:
- `apps/payroll/app/dashboard/contracts/new/page.tsx`

**فیلدها**:
- نام پیمان (text)
- شهر (text)
- تاریخ شروع (JalaliDatePicker)
- تاریخ پایان (JalaliDatePicker - optional)
- مدیر مالی (Select از لیست کاربران با role ADMIN)

**مراحل**:
1. کپی کردن ساختار فرم از metronic
2. استفاده از `react-hook-form` + `zod`
3. استفاده از `JalaliDatePicker` برای تاریخ‌ها
4. API call به `/api/payroll-contracts` با method POST
5. Redirect به `/dashboard/contracts` بعد از موفقیت

**تست**: ایجاد پیمان جدید و نمایش در لیست

---

### Task 2.2: صفحه ایجاد پرسنل جدید

**هدف**: فرم ایجاد پرسنل با تمام فیلدها

**فایل‌های جدید**:
- `apps/payroll/app/dashboard/personnel/new/page.tsx`

**فیلدها**:
- نام (text)
- نام خانوادگی (text)
- کد ملی (text - 10 رقم)
- شماره موبایل (text - 11 رقم با 09)
- کد پرسنلی (text)
- پیمان (Select از لیست پیمان‌های فعال)
- تاریخ استخدام (JalaliDatePicker)
- تاریخ ترک کار (JalaliDatePicker - optional)

**مراحل**:
1. کپی کردن ساختار فرم از metronic
2. استفاده از `react-hook-form` + `zod`
3. Validation کد ملی (10 رقم)
4. Validation موبایل (11 رقم با 09)
5. API call به `/api/payroll-personnel` با method POST
6. Redirect به `/dashboard/personnel` بعد از موفقیت

**تست**: ایجاد پرسنل جدید و نمایش در لیست

---

## اولویت‌بندی

### 🔴 High Priority (باید انجام شود)
- Task 1.1: رفع خطای SettingsProvider
- Task 1.2: RTL و Dark Mode
- Task 1.3: تغییر Portal Login به National Code
- Task 2.1: صفحه ایجاد پیمان
- Task 2.2: صفحه ایجاد پرسنل

### 🟡 Medium Priority (مهم ولی نه ضروری)
- بهبود آپلود تکی
- بهبود Sidebar
- Import از Excel

### 🟢 Low Priority (Nice to have)
- بهبود UI/UX
- Documentation
