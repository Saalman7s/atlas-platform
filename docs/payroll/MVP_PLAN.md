# MVP Plan — سامانه فیش حقوقی آنلاین (Payroll System)

> **تاریخ ایجاد:** 1404/01/24  
> **آخرین بروزرسانی:** 1404/01/25  
> **وضعیت:** ✅ MVP کامل شد  

---

## خلاصه اجرایی

سامانه فیش حقوقی یک پلتفرم متمرکز برای مدیریت و توزیع آنلاین فیش‌های حقوقی پرسنل شرکت‌های پیمانکاری است.

### Tech Stack
- **Frontend:** Next.js 16 (App Router) + TypeScript + Metronic UI + Tailwind CSS v4
- **Backend:** Next.js API Routes + Prisma ORM
- **Database:** PostgreSQL 16 (schema جداگانه: `payroll`)
- **Authentication:** NextAuth.js v4 (مدیران) + JWT مجزا (پرسنل با OTP)
- **SMS:** SMS.ir API (Verify + Bulk)
- **File Storage:** Local filesystem (`/app/uploads/payslips`)

---

## ✅ وضعیت MVP (تکمیل شده)

### Phase 1: Database & Backend ✅
- [x] Prisma schema با پیشوند `Payroll`
- [x] Migration اجرا شده
- [x] API پیمان‌ها (`/api/payroll-contracts`)
- [x] API پرسنل (`/api/payroll-personnel`)
- [x] API آپلود فیش (تکی + دسته‌ای)
- [x] API احراز هویت OTP (`/api/auth/otp/send`, `/api/auth/otp/verify`)
- [x] API پرتال پرسنل (`/api/portal/my-payslips`, `/api/portal/payslip/[id]/download`)
- [x] سرویس SMS واقعی (`lib/sms.ts` با SMS.ir)

### Phase 2: Dashboard (مدیران) ✅
- [x] Layout کامل Metronic
- [x] صفحه داشبورد با KPI
- [x] صفحه لیست پیمان‌ها + فرم ایجاد/ویرایش (Sheet)
- [x] صفحه لیست پرسنل + فرم ایجاد/ویرایش (Sheet)
- [x] صفحه لیست فیش‌ها
- [x] صفحه آپلود تکی
- [x] صفحه آپلود دسته‌ای

### Phase 3: Portal (پرسنل) ✅
- [x] صفحه ورود با OTP (طراحی Metronic)
- [x] صفحه لیست فیش‌ها (Card layout Metronic)
- [x] دانلود فیش PDF

### Phase 4: Integration & Polish ✅
- [x] سرویس SMS.ir با Verify API
- [x] Environment variables (`SMS_API_KEY`, `SMS_TEMPLATE_ID`, `SMS_LINE_NUMBER`)
- [x] کامپوننت‌های UI (Button, Input, Card, KeenIcon)
- [x] TypeScript errors برطرف شدند
- [x] Persian date با `@atlas/persian-date`

---

## فایل‌های کلیدی

### Backend
- `apps/payroll/lib/sms.ts` — سرویس SMS.ir
- `apps/payroll/lib/auth-personnel.ts` — JWT برای پرسنل
- `apps/payroll/app/api/auth/otp/send/route.ts` — ارسال OTP با SMS
- `apps/payroll/app/api/auth/otp/verify/route.ts` — تأیید OTP

### Frontend - Dashboard
- `apps/payroll/app/dashboard/contracts/page.tsx` — لیست پیمان‌ها
- `apps/payroll/app/dashboard/contracts/components/contract-form-sheet.tsx` — فرم پیمان
- `apps/payroll/app/dashboard/personnel/page.tsx` — لیست پرسنل
- `apps/payroll/app/dashboard/personnel/components/personnel-form-sheet.tsx` — فرم پرسنل
- `apps/payroll/app/dashboard/slips/upload/page.tsx` — آپلود تکی
- `apps/payroll/app/dashboard/slips/bulk-upload/page.tsx` — آپلود دسته‌ای

### Frontend - Portal
- `apps/payroll/app/portal/login/page.tsx` — ورود با OTP (Metronic design)
- `apps/payroll/app/portal/payslips/page.tsx` — لیست فیش‌ها (Card layout)

### UI Components
- `apps/payroll/components/ui/button.tsx`
- `apps/payroll/components/ui/input.tsx`
- `apps/payroll/components/ui/card.tsx`
- `apps/payroll/components/ui/keen-icon.tsx`

---

## تنظیمات محیط (Environment Variables)

```bash
# Database
PAYROLL_DATABASE_URL=postgresql://atlas:atlas@db:5432/payroll_db

# NextAuth
NEXTAUTH_SECRET=your-secret-here-min-32-chars
NEXTAUTH_URL=http://localhost:3003

# Redis
REDIS_URL=redis://redis:6379

# SMS.ir Configuration
SMS_API_KEY=your-sms-ir-api-key-here
SMS_TEMPLATE_ID=100000
SMS_LINE_NUMBER=your-line-number-here
```

---

## نکات فنی

### SMS.ir Integration
- **Verify API:** برای ارسال OTP (نیازی به خط اختصاصی ندارد)
- **Bulk API:** برای اطلاع‌رسانی‌های عمومی (نیاز به `SMS_LINE_NUMBER`)
- **Dev Mode:** در محیط development پیامک‌ها فقط در console لاگ می‌شوند

### Metronic UI Guidelines
- همه صفحات از `vendor/metronic/` کپی شده‌اند
- Button variants: `primary | secondary | outline | destructive | ghost`
- تاریخ‌ها با `toJalali` از `@atlas/persian-date`
- RTL spacing: `ps-4` نه `pl-4`

### Date Handling
- Schema: `z.string()` (نه `z.date()`)
- JalaliDatePicker: string برمی‌گرداند
- API: تاریخ‌ها به صورت ISO string ذخیره می‌شوند

---

## تست‌های لازم قبل از Production

### ✅ Checklist
- [ ] تست ارسال OTP واقعی با SMS.ir
- [ ] تست آپلود فیش PDF
- [ ] تست دانلود فیش از پرتال
- [ ] تست rate limiting OTP (3 درخواست در 10 دقیقه)
- [ ] تست auto-matching در bulk upload
- [ ] بررسی responsive design در موبایل
- [ ] تست با داده‌های واقعی (100+ فیش)

---

## مراحل بعدی (اختیاری - بعد از MVP)

### Priority 2: Important
- [ ] صفحه جزئیات پیمان با لیست پرسنل
- [ ] صفحه جزئیات پرسنل با تاریخچه فیش‌ها
- [ ] فیلتر و جستجوی پیشرفته در لیست‌ها
- [ ] Export به Excel
- [ ] گزارش‌گیری (تعداد فیش‌ها، پرسنل فعال، و غیره)

### Priority 3: Nice to Have
- [ ] نوتیفیکیشن پیامکی هنگام آپلود فیش جدید
- [ ] تاریخچه تغییرات (Audit log)
- [ ] نقش‌های دسترسی پیشرفته‌تر
- [ ] پشتیبان‌گیری خودکار
- [ ] Dark mode

---

## مستندات مرجع

- **Project Context:** `docs/payroll/PROJECT_CONTEXT.md`
- **Metronic Guidelines:** `docs/core/AGENT_TEMPLATE.md`, `docs/core/TEMPLATE.md`
- **Deployment:** `docs/core/deployment/PHASE_05_01.md` تا `PHASE_05_04.md`
- **AGENTS.md:** Repository root

---

**وضعیت نهایی:** ✅ MVP کامل و آماده تست  
**زمان صرف‌شده:** ~18 ساعت  
**تاریخ تکمیل:** 1404/01/25
