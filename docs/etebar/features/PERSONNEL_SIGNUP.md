# فرآیند ثبت‌نام و احراز هویت پرسنل
# Personnel Signup & Authentication Flow

**تاریخ ایجاد**: 1404/02/13  
**وضعیت**: در حال پیاده‌سازی (۱۴۰۵/۰۴/۱۸) — زیرساخت آماده، در حال اتصال  
**اولویت**: متوسط

> **به‌روزرسانی ۱۴۰۵/۰۴/۱۸:** بررسی کدبیس نشان داد بخش قابل‌توجهی از زیرساخت این سند از قبل آماده بوده، فقط به auth flow وصل نشده بود:
> - **مدل `OTP`** از قبل در `packages/core/database/prisma/etebar/schema.prisma` وجود دارد (فیلدهای `mobile`, `code`, `isUsed`, `attempts`, `expiresAt`) — منطبق با بخش ۹.۲ این سند.
> - **پکیج ارسال پیامک** از قبل در مونوریپو ساخته شده: `packages/core/sms` (provider: SMS.ir)، همون که `payroll` استفاده می‌کنه (`docs/payroll/features/SMS_INTEGRATION.md`) — نیازی به انتخاب سرویس جدید نیست، سوال باز بخش ۱۲ («کدام سرویس SMS استفاده شود؟») حل شده: **از `@atlas/sms` موجود استفاده می‌شود.**
> - آنچه واقعاً وجود نداشت: مسیرهای API اختصاصی `POST /api/auth/personnel/{verify,send-otp,register}` (بخش ۵ این سند) و صفحات چندمرحله‌ای (بخش ۶). فرم فعلی در `app/(auth)/register/page.tsx` یک فرم تک‌مرحله‌ای عمومی است (name/email/mobile/nationalCode/employmentType/personnelCode/password در یک قدم)، نه فرآیند ۳ مرحله‌ای OTP این سند.
> - این‌ها الان در حال ساخت هستند طبق بخش ۵، ۶، و ۱۰ همین سند، بدون تغییر در طراحی مستند‌شده.

---

## 1. خلاصه اجرایی

پرسنل سازمان‌ها (کارکنان) باید بتوانند در سیستم ثبت‌نام کنند و با احراز هویت بر اساس **کد پرسنلی**، **کد ملی** و **شماره موبایل** به حساب کاربری خود دسترسی پیدا کنند.

### تفاوت با ثبت‌نام فروشگاه:
- **پرسنل**: احراز هویت بر اساس لیست از پیش تعریف‌شده (Import Excel)
- **فروشگاه (Supplier)**: ثبت‌نام آزاد با تایید مدیر

---

## 2. پیش‌نیازها (Prerequisites)

### 2.1 داده‌های موجود در سیستم
قبل از ثبت‌نام، لیست پرسنل باید از طریق **Import Excel** وارد شده باشد:

```typescript
// مدل Personnel (از قبل موجود)
{
  personnelCode: string  // کد پرسنلی (اجباری)
  nationalCode: string   // کد ملی (اجباری)
  mobile: string         // شماره موبایل (اجباری)
  firstName: string
  lastName: string
  organizationId: string
  userId: string | null  // خالی تا زمان ثبت‌نام
}
```

### 2.2 تغییرات Schema (✅ انجام شده)
- فیلد `userId` به مدل `Personnel` اضافه شد
- رابطه one-to-one بین `User` و `Personnel` ایجاد شد
- Migration: `20260503035245_add_user_relation_to_personnel`

---

## 3. فرآیند ثبت‌نام پرسنل (Signup Flow)

```
┌─────────────────────────────────────────────────────────────┐
│  مرحله 1: ورود اطلاعات احراز هویت                           │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────┐
        │  کاربر وارد می‌کند:              │
        │  • کد پرسنلی                     │
        │  • کد ملی (10 رقم)              │
        │  • شماره موبایل (11 رقم)        │
        └─────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│  مرحله 2: بررسی وجود در لیست پرسنل                         │
└─────────────────────────────────────────────────────────────┘
                          │
        ┌─────────────────┴─────────────────┐
        │                                   │
        ▼                                   ▼
   ❌ یافت نشد                         ✅ یافت شد
   خطا: شما در لیست                   Personnel.userId === null?
   پرسنل نیستید                              │
                                    ┌─────────┴─────────┐
                                    │                   │
                                    ▼                   ▼
                              ✅ خالی است          ❌ پر است
                              ادامه فرآیند         خطا: قبلاً ثبت‌نام شده
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────┐
│  مرحله 3: ارسال OTP به موبایل                               │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────┐
        │  کاربر کد 6 رقمی را وارد می‌کند │
        └─────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│  مرحله 4: تعیین رمز عبور                                    │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────┐
        │  • رمز عبور (حداقل 6 کاراکتر)   │
        │  • تکرار رمز عبور                │
        └─────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│  مرحله 5: ایجاد User و اتصال به Personnel                   │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────┐
        │  User.create({                  │
        │    phone: personnel.mobile,     │
        │    name: firstName + lastName,  │
        │    role: "PERSONNEL",           │
        │    organizationId: personnel.org│
        │  })                             │
        │                                 │
        │  Personnel.update({             │
        │    userId: newUser.id           │
        │  })                             │
        └─────────────────────────────────┘
                          │
                          ▼
              ✅ ثبت‌نام موفق → لاگین خودکار
```

---

## 4. فیلدهای فرم ثبت‌نام

### 4.1 مرحله اول: احراز هویت
| فیلد | نوع | اجباری | Validation |
|------|-----|--------|------------|
| کد پرسنلی | `text` | ✅ | min: 1, max: 20 |
| کد ملی | `text` | ✅ | regex: `/^\d{10}$/` |
| شماره موبایل | `text` | ✅ | regex: `/^09\d{9}$/` |

### 4.2 مرحله دوم: تایید OTP
| فیلد | نوع | اجباری | Validation |
|------|-----|--------|------------|
| کد تایید | `text` | ✅ | regex: `/^\d{6}$/` |

### 4.3 مرحله سوم: تعیین رمز عبور
| فیلد | نوع | اجباری | Validation |
|------|-----|--------|------------|
| رمز عبور | `password` | ✅ | min: 6 |
| تکرار رمز عبور | `password` | ✅ | match: password |

---

## 5. API Endpoints

### 5.1 بررسی وجود پرسنل
```typescript
POST /api/auth/personnel/verify
Request:
{
  personnelCode: string
  nationalCode: string
  mobile: string
}

Response (Success):
{
  success: true,
  personnelId: string,
  firstName: string,
  lastName: string,
  organizationName: string
}

Response (Error):
{
  success: false,
  error: "PERSONNEL_NOT_FOUND" | "ALREADY_REGISTERED" | "INVALID_DATA"
}
```

### 5.2 ارسال OTP
```typescript
POST /api/auth/personnel/send-otp
Request:
{
  personnelId: string,
  mobile: string
}

Response:
{
  success: true,
  expiresAt: string // ISO timestamp
}
```

### 5.3 تایید OTP و ثبت‌نام
```typescript
POST /api/auth/personnel/register
Request:
{
  personnelId: string,
  mobile: string,
  otpCode: string,
  password: string
}

Response (Success):
{
  success: true,
  user: {
    id: string,
    name: string,
    role: "PERSONNEL"
  },
  session: { ... } // NextAuth session
}

Response (Error):
{
  success: false,
  error: "INVALID_OTP" | "OTP_EXPIRED" | "WEAK_PASSWORD"
}
```

---

## 6. مسیر صفحات (Routes)

### 6.1 صفحه اصلی ثبت‌نام
```
/register
```
- دو دکمه: "ثبت‌نام پرسنل" و "ثبت‌نام فروشگاه"
- طراحی بر اساس: `vendor/metronic/.../app/(auth)/register`

### 6.2 فرآیند ثبت‌نام پرسنل
```
/register/personnel/step-1  → احراز هویت
/register/personnel/step-2  → تایید OTP
/register/personnel/step-3  → تعیین رمز عبور
/register/personnel/success → موفقیت
```

---

## 7. قوانین کسب‌وکار (Business Rules)

### 7.1 محدودیت‌ها
- ✅ هر پرسنل فقط یک‌بار می‌تواند ثبت‌نام کند (`userId` unique)
- ✅ شماره موبایل باید با موبایل ثبت‌شده در Personnel مطابقت داشته باشد
- ✅ کد ملی باید معتبر باشد (الگوریتم checksum کد ملی ایران)
- ✅ OTP معتبر برای 5 دقیقه است
- ✅ حداکثر 3 بار تلاش اشتباه OTP → بلاک 15 دقیقه

### 7.2 امنیت
- رمز عبور با `bcrypt` hash می‌شود (cost: 12)
- OTP در مدل `OTP` ذخیره می‌شود با `expiresAt`
- Rate limiting: حداکثر 5 درخواست OTP در ساعت برای هر موبایل

---

## 8. فرآیند لاگین پرسنل

### 8.1 لاگین با رمز عبور
```typescript
POST /api/auth/signin
Request:
{
  phone: string,      // شماره موبایل
  password: string
}
```

### 8.2 لاگین با OTP (بدون رمز)
```typescript
// مرحله 1: درخواست OTP
POST /api/auth/login-otp/send
Request:
{
  phone: string
}

// مرحله 2: تایید OTP و لاگین
POST /api/auth/login-otp/verify
Request:
{
  phone: string,
  otpCode: string
}
```

---

## 9. مدل‌های مرتبط

### 9.1 User (بعد از ثبت‌نام پرسنل)
```typescript
{
  id: uuid,
  phone: "09123456789",        // از Personnel.mobile
  password: "hashed_password",
  name: "رضا کریمی",           // از Personnel
  role: "PERSONNEL",
  organizationId: uuid,        // از Personnel
  isActive: true,
  personnel: Personnel         // رابطه one-to-one
}
```

### 9.2 OTP
```typescript
{
  id: uuid,
  phone: "09123456789",
  code: "123456",
  expiresAt: DateTime,
  verified: false,
  attempts: 0,
  createdAt: DateTime
}
```

---

## 10. پیاده‌سازی (Implementation Checklist)

### Phase 1: Backend API
- [ ] `POST /api/auth/personnel/verify` - بررسی وجود پرسنل
- [ ] `POST /api/auth/personnel/send-otp` - ارسال OTP
- [ ] `POST /api/auth/personnel/register` - ثبت‌نام نهایی
- [ ] `POST /api/auth/login-otp/send` - لاگین با OTP
- [ ] `POST /api/auth/login-otp/verify` - تایید OTP لاگین
- [ ] سرویس ارسال SMS (کاوه‌نگار یا...)
- [ ] Validation: کد ملی ایران
- [ ] Rate limiting middleware

### Phase 2: Frontend Pages
- [ ] `/register` - صفحه انتخاب نوع ثبت‌نام
- [ ] `/register/personnel/step-1` - احراز هویت
- [ ] `/register/personnel/step-2` - تایید OTP
- [ ] `/register/personnel/step-3` - تعیین رمز عبور
- [ ] `/register/personnel/success` - موفقیت
- [ ] کامپوننت‌های Metronic: Form, Input, Button, OTP Input

### Phase 3: Testing
- [ ] Unit tests: validation functions
- [ ] Integration tests: API endpoints
- [ ] E2E tests: فرآیند کامل ثبت‌نام
- [ ] Security tests: rate limiting, OTP expiry

---

## 11. نکات فنی

### 11.1 Validation کد ملی ایران
```typescript
function isValidNationalCode(code: string): boolean {
  if (!/^\d{10}$/.test(code)) return false;
  
  const check = parseInt(code[9]);
  const sum = code
    .split('')
    .slice(0, 9)
    .reduce((acc, digit, index) => acc + parseInt(digit) * (10 - index), 0);
  
  const remainder = sum % 11;
  return (remainder < 2 && check === remainder) || 
         (remainder >= 2 && check === 11 - remainder);
}
```

### 11.2 OTP Generator
```typescript
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
```

### 11.3 Rate Limiting
```typescript
// حداکثر 5 OTP در ساعت
const otpRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  keyGenerator: (req) => req.body.mobile
});
```

---

## 12. سوالات باز (Open Questions) — تصمیم‌گیری‌شده در ۱۴۰۵/۰۴/۱۸

- [x] کدام سرویس SMS استفاده شود؟ → **`@atlas/sms` موجود (SMS.ir)** — همون که payroll استفاده می‌کنه، نیازی به سرویس جدید نبود.
- [x] آیا پرسنل می‌توانند رمز عبور خود را فراموش کنند؟ → **بله**، با همون مکانیزم OTP موجود (فرآیند مشابه لاگین با OTP در بخش ۸.۲، فقط منتهی به صفحه‌ی تعیین رمز جدید).
- [x] آیا پرسنل می‌توانند شماره موبایل خود را تغییر دهند؟ → **خیر، فعلاً نه** — چون شماره موبایل بخشی از احراز هویت اولیه (مطابقت با Personnel import‌شده) است؛ تغییر آن نیازمند فرآیند جداگانه با تأیید مدیر است که در scope این فاز نیست.
- [x] آیا نیاز به تایید مدیر بعد از ثبت‌نام است؟ → **خیر** — چون احراز هویت از قبل از طریق تطابق با لیست Personnel (که خودش توسط مدیر/مالی import شده) انجام می‌شود؛ ثبت‌نام موفق = فعال‌سازی فوری.
- [x] آیا پرسنل غیرفعال (status: INACTIVE) می‌توانند ثبت‌نام کنند؟ → **خیر** — اگر `Personnel.status === 'INACTIVE'`، endpoint تایید (`/api/auth/personnel/verify`) باید خطای مشخص برگرداند (نه همون خطای عمومی «یافت نشد»، تا کاربر بفهمه پرسنل غیرفعاله، نه اینکه در لیست نیست).

---

## 13. مراجع

- Schema: `packages/core/database/prisma/etebar/schema.prisma`
- Migration: `20260503035245_add_user_relation_to_personnel`
- UI Guidelines: `docs/core/AGENT_TEMPLATE.md`
- Metronic Auth: `vendor/metronic/.../app/(auth)/`
- Project Context: `docs/etebar/PROJECT_CONTEXT.md`

---

**آخرین به‌روزرسانی**: 1404/02/13  
**نویسنده**: Development Team
