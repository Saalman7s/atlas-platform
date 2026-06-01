# فرایند احراز هویت و ثبت‌نام — سامانه فیش حقوقی

> **هدف**: مستندسازی کامل فرایند ورود پرسنل و مدیران + رفع مشکلات فیلدهای اجباری

---

## 📋 معماری احراز هویت

### 1. احراز هویت مدیران (Admin Portal)

**مسیر**: `/login`  
**روش**: Email + Password (NextAuth.js v4)

#### فایل‌های مرتبط
- `apps/payroll/lib/auth.ts` — NextAuth config
- `apps/payroll/app/api/auth/[...nextauth]/route.ts` — NextAuth handler
- `apps/payroll/app/(auth)/login/page.tsx` — صفحه ورود

#### نقش‌های مدیریتی
- `SUPER_ADMIN`: دسترسی کامل به همه پیمان‌ها
- `ADMIN`: دسترسی کامل به همه پیمان‌ها
- `ORGANIZATION_ADMIN`: دسترسی فقط به پیمان‌های خودش

---

### 2. احراز هویت پرسنل (Personnel Portal)

**مسیر**: `/portal/login`  
**روش**: OTP-based (کد ملی + کد 6 رقمی پیامکی)

#### فایل‌های مرتبط
- `apps/payroll/lib/auth-personnel.ts` — JWT token برای پرسنل
- `apps/payroll/app/api/auth/otp/send/route.ts` — ارسال OTP
- `apps/payroll/app/api/auth/otp/verify/route.ts` — تایید OTP
- `apps/payroll/app/api/auth/personnel/login/route.ts` — ورود با کد ملی (بدون OTP)
- `apps/payroll/app/portal/(auth)/login/page.tsx` — صفحه ورود پرسنل

---

## 🎯 سناریوهای احراز هویت پرسنل

### سناریو 1: پرسنل با موبایل ثبت‌شده (✅ فعلی)
1. پرسنل کد ملی را وارد می‌کند
2. OTP به موبایل ارسال می‌شود
3. پرسنل کد را وارد می‌کند
4. ورود موفق

### سناریو 2: پرسنل بدون موبایل (❌ نیاز به پیاده‌سازی)
**مشکل**: پرسنل در سیستم ثبت شده اما `mobile` خالی است.

**راه‌حل پیشنهادی**:
1. پرسنل کد ملی را وارد می‌کند
2. سیستم تشخیص می‌دهد `mobile` خالی است
3. فرم تکمیلی نمایش داده می‌شود:
   - کد پرسنلی (برای احراز هویت)
   - شماره موبایل جدید
4. سیستم بررسی می‌کند:
   - کد ملی + کد پرسنلی مطابقت دارند؟
   - موبایل تکراری نیست؟
5. موبایل برای پرسنل ذخیره می‌شود
6. OTP به موبایل جدید ارسال می‌شود
7. پرسنل کد را وارد می‌کند
8. ورود موفق

### سناریو 3: پرسنل جدید (خارج از scope فعلی)
**توضیح**: پرسنل اصلاً در سیستم ثبت نشده.  
**راه‌حل**: مدیر باید ابتدا پرسنل را در پنل مدیریت ثبت کند.

---

## 🔧 تسک‌های مورد نیاز

### Task 1 — اختیاری کردن mobile و joinDate در فرم دستی
**وضعیت:** ✅ DONE  
**فایل:** `apps/payroll/app/dashboard/personnel/components/personnel-form-sheet.tsx`

---

### Task 2 — اختیاری کردن mobile و joinDate در API
**وضعیت:** ✅ DONE  
**فایل:** `apps/payroll/app/api/payroll-personnel/route.ts`

---

### Task 3 — بررسی mobile در API ارسال OTP
**وضعیت:** ✅ DONE  
**فایل:** `apps/payroll/app/api/auth/otp/send/route.ts`

**تغییرات:**
```typescript
if (!personnel.mobile) {
  return NextResponse.json({ 
    error: 'شماره موبایل ثبت نشده است', 
    code: 'MOBILE_NOT_REGISTERED',
    personnelId: personnel.id 
  }, { status: 400 })
}
```

---

### Task 4 — API ثبت موبایل با احراز کد پرسنلی
**وضعیت:** ❌ TODO  
**فایل جدید:** `apps/payroll/app/api/auth/personnel/register-mobile/route.ts`

**ورودی:**
```typescript
{
  nationalCode: string,
  personnelCode: string,
  mobile: string
}
```

---

### Task 5 — UI فرم ثبت موبایل
**وضعیت:** ❌ TODO  
**فایل:** `apps/payroll/app/portal/(auth)/login/page.tsx`

---

## 📊 مدل‌های دیتابیس

### PayrollPersonnel
```prisma
model PayrollPersonnel {
  id            String          @id @default(cuid())
  firstName     String
  lastName      String
  nationalCode  String          @unique
  mobile        String?         @unique    // ⚠️ nullable
  personnelCode String
  contractId    String
  joinDate      DateTime?                  // ⚠️ nullable
  isActive      Boolean         @default(true)
}
```

### OTP
```prisma
model OTP {
  id           String   @id @default(cuid())
  nationalCode String
  code         String
  expiresAt    DateTime
  attempts     Int      @default(0)
  isUsed       Boolean  @default(false)
}
```

---

## 🔐 امنیت

### Rate Limiting
- **OTP Send**: حداکثر 3 درخواست در 10 دقیقه (فعلی ✅)
- **Register Mobile**: حداکثر 5 تلاش در 15 دقیقه (نیاز به پیاده‌سازی ❌)

### Validation
- کد ملی: دقیقاً 10 رقم
- موبایل: 11 رقم، شروع با 09
- کد پرسنلی: حداقل 1 کاراکتر
- OTP: 6 رقم، اعتبار 5 دقیقه

### Session Management
- **مدیران**: JWT در HTTP-only cookie (NextAuth)
- **پرسنل**: JWT در HTTP-only cookie (`personnel_token`)
- **Expiry**: 7 روز

---

## 📝 چک‌لیست پیاده‌سازی

- [x] Task 1: اختیاری کردن mobile و joinDate در فرم دستی
- [x] Task 2: اختیاری کردن mobile و joinDate در API
- [x] Task 3: بررسی mobile در API ارسال OTP
- [ ] Task 4: API ثبت موبایل با احراز کد پرسنلی
- [ ] Task 5: UI فرم ثبت موبایل

---

**یادآوری**: برای جزئیات کامل Task 4 و 5، به نسخه قبلی این فایل مراجعه کنید.
