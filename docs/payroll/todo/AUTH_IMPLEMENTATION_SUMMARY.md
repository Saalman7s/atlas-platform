# خلاصه پیاده‌سازی احراز هویت پرسنل با OTP

> **تاریخ**: 2 ژوئن 2025  
> **وضعیت**: ✅ کامل شد

---

## ✅ تسک‌های انجام شده

### Task 4: API ثبت موبایل با احراز کد پرسنلی
**فایل**: `apps/payroll/app/api/auth/personnel/register-mobile/route.ts`

**ویژگی‌ها**:
- اعتبارسنجی کد ملی (10 رقم)
- اعتبارسنجی کد پرسنلی (تطبیق با رکورد پرسنل)
- اعتبارسنجی شماره موبایل (11 رقم، شروع با 09)
- بررسی تکراری نبودن موبایل
- Rate limiting: حداکثر 5 تلاش در 15 دقیقه
- به‌روزرسانی رکورد پرسنل با موبایل جدید

**Endpoint**: `POST /api/auth/personnel/register-mobile`

**ورودی**:
```json
{
  "nationalCode": "1234567890",
  "personnelCode": "P001",
  "mobile": "09123456789"
}
```

**خروجی موفق**:
```json
{
  "success": true,
  "message": "شماره موبایل با موفقیت ثبت شد",
  "personnelId": "clxxx..."
}
```

**خطاهای ممکن**:
- 400: داده‌های نامعتبر (فرمت کد ملی، موبایل)
- 400: کد پرسنلی صحیح نیست
- 400: شماره موبایل قبلاً ثبت شده
- 403: حساب کاربری غیرفعال
- 404: پرسنل یافت نشد
- 409: موبایل تکراری (برای پرسنل دیگر)
- 429: تعداد تلاش بیش از حد

---

### Task 5: UI فرم ثبت موبایل
**فایل**: `apps/payroll/app/(auth)/login/page.tsx`

**تغییرات**:
- اضافه شدن سه مرحله برای ورود پرسنل:
  1. **national-code**: ورود کد ملی و ارسال OTP
  2. **register-mobile**: ثبت موبایل (اگر ثبت نشده بود)
  3. **otp**: تایید کد 6 رقمی

**جریان کاربر**:

```
1. پرسنل کد ملی را وارد می‌کند
   ↓
2. سیستم بررسی می‌کند: آیا موبایل دارد؟
   ├─ بله → کد OTP ارسال می‌شود (مرحله 3)
   └─ خیر → فرم ثبت موبایل نمایش داده می‌شود (مرحله 2)
        ↓
3. پرسنل کد پرسنلی + موبایل را وارد می‌کند
   ↓
4. سیستم موبایل را ذخیره می‌کند
   ↓
5. OTP ارسال می‌شود (مرحله 3)
   ↓
6. پرسنل کد 6 رقمی را وارد می‌کند
   ↓
7. ورود موفق → هدایت به /portal/payslips
```

**فیچرهای UI**:
- پیام‌های راهنما برای هر فیلد
- Validation در سمت کلاینت (طول فیلدها، فرمت)
- نمایش خطاها با رنگ destructive
- دکمه بازگشت در مراحل 2 و 3
- غیرفعال کردن دکمه‌ها در حین loading
- RTL support کامل
- Input direction: ltr برای کد ملی، موبایل، OTP

---

## 🧪 تست‌های انجام شده

### ✅ TypeScript Check
```bash
cd apps/payroll && npx tsc --noEmit
# ✅ بدون خطا
```

### ✅ فایل‌های ساخته شده
- `apps/payroll/app/api/auth/personnel/register-mobile/route.ts` (3.2K)
- `apps/payroll/app/(auth)/login/page.tsx` (16K)

---

## 📊 API Flow Diagram

```
POST /api/auth/otp/send
  ↓
  ├─ personnel.mobile exists?
  │  ├─ Yes → Send OTP → { success: true }
  │  └─ No  → { error: "...", code: "MOBILE_NOT_REGISTERED", personnelId: "..." }
  │            ↓
  │       Frontend detects code → Show register-mobile form
  │            ↓
  │       POST /api/auth/personnel/register-mobile
  │            ↓
  │       { nationalCode, personnelCode, mobile }
  │            ↓
  │       Validate personnelCode → Update personnel.mobile
  │            ↓
  │       { success: true, personnelId: "..." }
  │            ↓
  │       POST /api/auth/otp/send (again)
  │            ↓
  │       { success: true } → OTP sent
  │            ↓
  └──> POST /api/auth/otp/verify
       ↓
       { nationalCode, code }
       ↓
       { success: true, token: "..." }
       ↓
       Set personnel_token cookie → Redirect to /portal/payslips
```

---

## 🔐 امنیت

### Rate Limiting
- **OTP Send**: 3 درخواست در 10 دقیقه (موجود قبلی)
- **Register Mobile**: 5 تلاش در 15 دقیقه (جدید ✅)

### Validation
- کد ملی: `/^\d{10}$/`
- موبایل: `/^09\d{9}$/`
- کد پرسنلی: حداقل 1 کاراکتر
- OTP: 6 رقم، اعتبار 5 دقیقه

### Authentication
- مدیران: NextAuth.js با session cookie
- پرسنل: JWT در `personnel_token` cookie (HTTP-only)

---

## 📝 نکات پیاده‌سازی

### قوانین رعایت شده از AGENT_TEMPLATE.md
- ✅ استفاده از کامپوننت‌های Metronic (`Button`, `Input`, `Card`, `Tabs`)
- ✅ RTL: استفاده از `me-*` و `ms-*` به جای `ml-*` و `mr-*`
- ✅ رنگ‌ها از design tokens: `bg-destructive/10`, `text-success`, etc.
- ✅ Form validation با zod در API
- ✅ TypeScript strict mode بدون خطا
- ✅ منبع Metronic در کامنت اول فایل

### الگوهای استفاده شده
- Multi-step form با state management
- Conditional rendering بر اساس `personnelStep`
- Error handling با پیام‌های فارسی
- Loading states برای UX بهتر
- Input masking (فقط اعداد) برای کد ملی و موبایل

---

## 🚀 مراحل بعدی (اختیاری)

### پیشنهادات بهبود
- [ ] افزودن countdown timer برای OTP (5:00 → 0:00)
- [ ] دکمه "ارسال مجدد کد" پس از انقضای OTP
- [ ] نمایش 4 رقم آخر موبایل در مرحله OTP
- [ ] افزودن Captcha برای جلوگیری از spam
- [ ] لاگ تلاش‌های ناموفق ورود (security audit)
- [ ] تست E2E با Playwright یا Cypress

---

## 📚 مراجع

- `docs/payroll/AUTH_FLOW.md` — فرایند احراز هویت کامل
- `docs/payroll/PROJECT_CONTEXT.md` — معماری و مدل‌های دیتابیس
- `docs/core/AGENT_TEMPLATE.md` — قوانین UI و Metronic
- `packages/core/database/prisma/payroll/schema.prisma` — مدل PayrollPersonnel

---

**پایان پیاده‌سازی** — تسک‌های 4 و 5 از `AUTH_FLOW.md` با موفقیت کامل شدند ✅
