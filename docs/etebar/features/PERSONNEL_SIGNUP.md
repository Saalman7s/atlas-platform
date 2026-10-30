# فرآیند ثبت‌نام و احراز هویت پرسنل
# Personnel Signup & Authentication Flow

**تاریخ ایجاد**: 1404/02/13  
**وضعیت**: پیاده‌سازی شده (۱۴۰۵/۰۴/۲۲) — ورود/ثبت‌نام یکپارچه برای همه‌ی نقش‌ها، شامل بازنشسته‌ها  
**اولویت**: متوسط

> **به‌روزرسانی ۱۴۰۵/۰۶/۲۴ — احراز هویت زحل اضافه شد:** جزئیات کامل و مرجع اصلی از این به بعد
> [`docs/etebar/features/IDENTITY_VERIFICATION.md`](./IDENTITY_VERIFICATION.md) است؛ این‌جا فقط
> تغییرات مستقیم روی فرم/فلوی این سند خلاصه می‌شود:
> - **مرحلهٔ ۱ فرم** حالا در هر دو حالت `CODE` و `NATIONAL` کد ملی می‌گیرد (قبلاً فقط در `NATIONAL`)
>   + **تاریخ تولد** (تقویم جلالی) + **چک‌باکس رضایت** («با استعلام اطلاعات هویتی و مالکیت شماره
>   موبایل من از مراجع رسمی موافقم» — اجباری). این سه فیلد برای استعلام شاهکار + ثبت احوال زحل‌اند.
> - **خطاهای جدید مرحلهٔ ۱** (روی همان `POST /api/auth/personnel/verify`، در کنار خطاهای §۵.۱ قبلی):
>   `MOBILE_NOT_OWNED` (موبایل به نام کد ملی نیست) · `IDENTITY_NOT_MATCHED` · `IDENTITY_DECEASED` ·
>   `NAME_MISMATCH` (نام رکورد با ثبت احوال نمی‌خواند → «نیازمند بررسی» مدیر) · `RATE_LIMITED` ·
>   پیام عمومی «سامانهٔ استعلام موقتاً در دسترس نیست» برای خطاهای provider — همه به‌جز
>   `NAME_MISMATCH` مانع ثبت‌نام می‌شوند (در حالت `enforce`؛ با تنظیمات `shadow`/`off` فقط لاگ
>   می‌شود). متن دقیق پیام‌ها: `IDENTITY_VERIFICATION.md` §۷.۲.
> - **پاسخ موفق `verify`** حالا `attendanceStatus` هم برمی‌گرداند — برای نشان‌دادن پیشاپیش بنر
>   غیبت در مرحلهٔ ۳ فرم، قبل از تکمیل ثبت‌نام.
> - **پاسخ `register`** حالا `signInBlocked: 'ABSENT' | null` هم دارد — `null` یعنی ورود خودکار طبق
>   بخش ۳ زیر انجام می‌شود؛ `'ABSENT'` یعنی ثبت‌نام و احراز هویت کامل شدند ولی طبق آخرین «ورود
>   لیست غیبت» ورود بسته است (پیام در صفحهٔ موفقیت + `/login` بعدی هم ۴۲۳ می‌دهد، بدون ارسال OTP).
> - **§۱۲ («آیا پرسنل می‌توانند شماره موبایل خود را تغییر دهند؟»)** دیگر باز نیست — پاسخ زیر
>   به‌روز شد: بله، از طریق شاهکار + OTP شمارهٔ جدید.
>
> **به‌روزرسانی ۱۴۰۵/۰۴/۲۹:** باگ اصلی ثبت‌نام رفع شد — بسیاری از رکوردهای `Personnel` موقع ایمپورت اکسل فقط کد پرسنلی/کد ملی داشتند (بدون موبایل)، ولی مرحله‌ی ۱ ثبت‌نام (`POST /api/auth/personnel/verify`) موبایل واردشده رو هم در `where` می‌گنجاند — یعنی برای این رکوردها همیشه `PERSONNEL_NOT_FOUND` برمی‌گشت و اصلاً نمی‌تونستن ثبت‌نام کنن. راه‌حل: احراز هویت مرحله‌ی ۱ از «کد + موبایل» به «کد + نام و نام‌خانوادگی» تغییر کرد (بخش‌های ۴.۱ و ۵.۱ پایین به‌روز شدن)؛ موبایل واردشده دیگه پیش‌شرط match نیست، بلکه در پایان فرآیند (`POST /api/auth/personnel/register`) واقعاً روی `Personnel.mobile` نوشته می‌شه. تطبیق نام با `personnelNameMatches()` (`lib/utils/personnel-name-match.ts`) انجام می‌شه — فاصله‌های داخلی و ترتیب نام/نام‌خانوادگی نادیده گرفته می‌شن (چون در داده‌ی واقعی هم «آخوند صنوبری» و هم «آخوندصنوبری» دیده شده)، ولی substring/fuzzy نیست. اگر `Personnel.mobile` از قبل پر بود (رکورد قبلاً موبایل داشته)، هنوز هم باید با ورودی یکسان باشه (خطای `MOBILE_MISMATCH`) — این تغییر فقط رکوردهای بدون موبایل رو باز می‌کنه، امنیت رکوردهای قبلاً متصل رو کم نمی‌کنه.
>
> **به‌روزرسانی ۱۴۰۵/۰۴/۲۲:** فاز بعدی این سند تکمیل شد — ورود دیگه محدود به «پرسنل» نیست، برای همه‌ی نقش‌ها (مدیر، پرسنل، فروشگاه) از یک نقطه‌ی ورود شماره‌موبایل‌محور می‌گذره:
> - **`/login` یکپارچه** — کاربر شماره موبایل وارد می‌کنه؛ `POST /api/auth/identify` چک می‌کنه User با این شماره هست یا نه. اگه هست: OTP به‌صورت پیش‌فرض ارسال می‌شه (segmented `InputOTP` از `@atlas/ui`، پورت‌شده از Metronic)، رمز عبور فقط به‌عنوان مسیر جایگزین (برای وقتی سرویس پیامک قطعه) در دسترسه — نه برعکس. اگه نیست: بین «پرسنل سازمان هستم» / «بازنشسته هستم» / «فروشگاه هستم» انتخاب می‌کنه.
> - **تأیید پرسنل شاغل دو‌حالته شد** — `personnelVerifySchema` دیگه هر سه فیلد رو همزمان اجباری نمی‌کنه؛ `mode: 'CODE'` (کد پرسنلی + موبایل، برای رسمی/قراردادی) یا `mode: 'NATIONAL'` (کد ملی + موبایل، برای ارکان ثالث که معمولاً کد پرسنلی داخلی ندارن). این باگ اصلی «اطلاعات وارد شده مطابقت ندارد» رو حل کرد.
> - **ثبت‌نام پرسنل بازنشسته** (بخش جدید، پایین این سند) — برای کسانی که اصلاً در لیست `Personnel` imported نیستن.
> - **صفحه‌ی قدیمی `/register`** (فرم تک‌مرحله‌ای عمومی که این سند در به‌روزرسانی قبلی بهش اشاره کرده بود) یک باگ امنیتی واقعی داشت: بدون تطبیق با لیست imported یک رکورد `Personnel` دلخواه می‌ساخت و `role` کاربر رو هم درست ست نمی‌کرد (پیش‌فرض `OPERATOR`). این صفحه الان به `/login` ریدایرکت می‌شه و دیگه در دسترس نیست.
> - **سوییچر پنل مدیریت/شخصی** — مدیرانی که شماره موبایلشون با یک رکورد `Personnel` مطابقت داره، از هدر می‌تونن بین «پنل مدیریت» و «پنل شخصی» (دقیقاً همون چیزی که خودِ آن پرسنل می‌بینه) سوییچ کنن. جزئیات در `docs/etebar/ROADMAP.md`.
>
> **به‌روزرسانی ۱۴۰۵/۰۴/۱۸ (قبلی):** بررسی کدبیس نشان داد بخش قابل‌توجهی از زیرساخت این سند از قبل آماده بوده، فقط به auth flow وصل نشده بود:
> - **مدل `OTP`** از قبل در `packages/core/database/prisma/etebar/schema.prisma` وجود دارد (فیلدهای `mobile`, `code`, `isUsed`, `attempts`, `expiresAt`) — منطبق با بخش ۹.۲ این سند.
> - **پکیج ارسال پیامک** از قبل در مونوریپو ساخته شده: `packages/core/sms` (provider: SMS.ir)، همون که `payroll` استفاده می‌کنه (`docs/payroll/features/SMS_INTEGRATION.md`) — نیازی به انتخاب سرویس جدید نیست، سوال باز بخش ۱۲ («کدام سرویس SMS استفاده شود؟») حل شده: **از `@atlas/sms` موجود استفاده می‌شود.**
> - آنچه واقعاً وجود نداشت: مسیرهای API اختصاصی `POST /api/auth/personnel/{verify,send-otp,register}` (بخش ۵ این سند) و صفحات چندمرحله‌ای (بخش ۶).

---

## 0. ثبت‌نام پرسنل بازنشسته (اضافه‌شده ۱۴۰۵/۰۴/۲۲)

بازنشسته‌ها در لیست `Personnel` imported نیستن، پس نمی‌تونن از فرآیند تطبیق (بخش ۳ پایین) رد بشن. یک مسیر جدا دارن:

```
/register/personnel/retired/step-1  → فرم خودشون: نام، نام‌خانوادگی، کد ملی، موبایل (الزامی) + کد پرسنلی (اختیاری)
/register/personnel/retired/step-2  → تایید OTP (همون InputOTP، همون endpoint ارسال مجدد)
/register/personnel/retired/step-3  → رمز عبور (اختیاری — اگه خالی بمونه، OTP تنها راه ورود می‌مونه)
```

- **`POST /api/auth/personnel/retired/create`** (جای «verify») — بر خلاف پرسنل شاغل، رکورد `Personnel` رو همین‌جا می‌سازه (نه پیدا می‌کنه)؛ چک تکراری‌بودن موبایل/کد‌ملی/کد‌پرسنلی رو انجام می‌ده، `employmentStatus: RETIRED` ست می‌کنه، سازمان رو با `db.organization.findFirst()` تعیین می‌کنه (فرض تک‌سازمانی — TODO در ROADMAP).
- **`POST /api/auth/personnel/retired/register`** — تایید OTP + ساخت `User`؛ اگه رمز عبور وارد نشده باشه، یک رمز تصادفی غیرقابل‌حدس سمت سرور ساخته می‌شه (چون `User.password` در schema اجباریه) و کاربر برای ورود بعدی به `/login` (OTP) هدایت می‌شه، نه auto-sign-in.
- ورود بعدی این افراد دقیقاً از همون `/login` یکپارچه‌ی بالا انجام می‌شه — تفاوتی با پرسنل شاغل ندارن.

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
        │  • کد پرسنلی یا کد ملی           │
        │  • نام و نام‌خانوادگی            │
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
| کد پرسنلی (mode=CODE) یا کد ملی (mode=NATIONAL) | `text` | ✅ | کد پرسنلی: min 1 max 20 — کد ملی: regex `/^\d{10}$/` + checksum |
| نام | `text` | ✅ | min: 1, max: 80 — با نام رکورد `Personnel` باید (بعد از نرمال‌سازی) یکسان باشد |
| نام‌خانوادگی | `text` | ✅ | min: 1, max: 80 — با نام‌خانوادگی رکورد `Personnel` باید (بعد از نرمال‌سازی) یکسان باشد |
| شماره موبایل | `text` | ✅ | regex: `/^09\d{9}$/` — اگر `Personnel.mobile` قبلاً خالی بود، همین شماره در پایان فرآیند به رکورد متصل می‌شود |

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
Request (mode=CODE, رسمی/قراردادی):
{
  mode: "CODE"
  personnelCode: string
  firstName: string
  lastName: string
  mobile: string
}
Request (mode=NATIONAL, ارکان ثالث):
{
  mode: "NATIONAL"
  nationalCode: string
  firstName: string
  lastName: string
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
  error: "PERSONNEL_NOT_FOUND" | "PERSONNEL_INACTIVE" | "ALREADY_REGISTERED" | "MOBILE_MISMATCH"
}
```
- `PERSONNEL_NOT_FOUND` هم برای «کد پیدا نشد» و هم برای «کد پیدا شد ولی نام مطابقت نداشت» برگردانده می‌شود (عمداً یکسان، برای عدم افشای اینکه کد معتبر است یا نه).
- `MOBILE_MISMATCH` یعنی `Personnel.mobile` از قبل مقدار دارد و با موبایل واردشده یکی نیست.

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

### 8.2 لاگین با OTP (بدون رمز) — ⚠️ حذف شد (۱۴۰۵/۰۸/۰۹)

> ورود رمز-اول شد؛ route های `login-otp/{send,verify}` حذف شده‌اند و OTP فقط برای `password/forgot/*` و ثبت‌نام می‌ماند. بلوک زیر فقط سابقه است.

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
- [x] `POST /api/auth/personnel/verify` - بررسی وجود پرسنل (از ۱۴۰۵/۰۸/۰۹ فقط با کد ملی + تاریخ تولد؛ حالت‌های CODE/NATIONAL حذف شد)
- [x] `POST /api/auth/personnel/send-otp` - ارسال OTP
- [x] `POST /api/auth/personnel/register` - ثبت‌نام نهایی
- [x] `POST /api/auth/identify` - قدم اول ورود یکپارچه (بررسی وجود هر نوع کاربر با شماره موبایل)
- [x] ~~`POST /api/auth/login-otp/send`~~ - **حذف شد ۱۴۰۵/۰۸/۰۹** (ورود رمز-اول)
- [x] ~~تایید OTP لاگین~~ - provider «otp» در `@atlas/auth` می‌ماند (vakil-yar)، ولی در `apps/etebar/lib/auth.ts` فیلتر شد
- [x] ~~`retired/create` + `retired/register`~~ - **حذف شد ۱۴۰۵/۰۸/۰۹**؛ بازنشستهٔ در فهرست از فرم واحد، و خارج از فهرست طبق `IDENTITY_VERIFICATION.md` §۷.۴
- [x] سرویس ارسال SMS - `@atlas/sms` (SMS.ir)
- [x] Validation: کد ملی ایران
- [ ] Rate limiting middleware - فقط rate limit ساده‌ی OTP (۵ در ساعت) در `lib/otp.ts` هست، middleware عمومی‌تر نه

### Phase 2: Frontend Pages
- [x] `/login` - ورود یکپارچه با شماره موبایل برای همه‌ی نقش‌ها (جایگزین «صفحه انتخاب نوع ثبت‌نام» قدیمی)
- [x] `/register/personnel/step-1` - احراز هویت (CODE/NATIONAL)
- [x] `/register/personnel/step-2` - تایید OTP (segmented `InputOTP`)
- [x] `/register/personnel/step-3` - تعیین رمز عبور
- [x] `/register/personnel/success` - موفقیت
- [x] `/register/personnel/retired/step-{1,2,3}` - ثبت‌نام بازنشسته
- [x] کامپوننت‌های Metronic: Form, Input, Button, OTP Input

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
- [x] آیا پرسنل می‌توانند شماره موبایل خود را تغییر دهند؟ → **بله (از ۱۴۰۵/۰۶/۲۴)** — مسیر
      self-service دو مرحله‌ای: `POST /api/personnel/me/mobile-change/start` (پیش‌نیاز: کد ملی
      قبلاً با ثبت احوال تأیید شده باشد؛ شاهکار شمارهٔ جدید + کد ملی چک می‌شود، شمارهٔ متعلق به
      حساب دیگری رد می‌شود) → `POST /api/personnel/me/mobile-change/confirm` (تأیید OTP شمارهٔ
      جدید) → `Personnel.mobile` و `User.phone` هم‌زمان عوض می‌شوند، `requireReLogin: true`
      برمی‌گردد (session قبلی باطل می‌شود، ورود بعدی با شمارهٔ جدید). مدیر هم می‌تواند از پنل
      پرسنل موبایل را عوض کند (بدون OTP) — `User.phone` متصل خودکار هم‌گام می‌شود. جزئیات کامل:
      `IDENTITY_VERIFICATION.md` §۷.۶.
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

**آخرین به‌روزرسانی**: ۱۴۰۵/۰۴/۲۹  
**نویسنده**: Development Team
