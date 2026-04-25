# پیاده‌سازی ورود دوگانه (مدیران و پرسنل)

## طراحی UI - Branded Layout

صفحه ورود از قالب **Branded** مترونیک استفاده می‌کند که شامل یک صفحه دو ستونی با تصویر برند در سمت راست و فرم ورود در سمت چپ است.

## نسخه MVP - ورود ساده پرسنل

در نسخه MVP، پرسنل فقط با کد ملی وارد می‌شوند (بدون OTP). این برای سرعت توسعه و تست اولیه است. OTP در نسخه‌های بعدی اضافه خواهد شد.

## مشکل و راه‌حل

**مشکل**: خطای `CLIENT_FETCH_ERROR` در NextAuth به دلیل استفاده نادرست از provider id.

**راه‌حل**: در `@atlas/auth` دو provider با id های `password` و `otp` تعریف شده است. باید از `signIn("password")` استفاده کنیم، نه `signIn("credentials")`.

## نقطه ورود واحد

تمام کاربران (مدیران و پرسنل) از مسیر `/login` وارد می‌شوند و با انتخاب تب مناسب، روش احراز هویت خود را انتخاب می‌کنند.

صفحه ورود payroll به‌روزرسانی شد تا از دو روش احراز هویت پشتیبانی کند:

### 1. ورود مدیران (Managers)
- **روش**: نام کاربری/ایمیل + رمز عبور
- **احراز هویت**: NextAuth.js با credentials provider
- **مسیر هدف**: `/dashboard`
- **Provider ID**: `password` (از `@atlas/auth`)

### 2. ورود پرسنل (Personnel)
- **روش**: کد ملی (MVP - بدون OTP)
- **احراز هویت**: JWT token با HttpOnly cookie
- **مسیر هدف**: `/portal/payslips`
- **API**: `/api/auth/personnel/login`

## فایل‌های تغییر یافته

### 1. `apps/payroll/app/(auth)/layout.tsx`
- تغییر از classic layout به branded layout
- افزودن تصویر پس‌زمینه برند
- نمایش لوگو و توضیحات سامانه در سمت راست
- مرجع: `vendor/metronic/metronic-tailwind-react-demos/app/(auth)/layouts/branded.tsx`

### 2. `apps/payroll/app/(auth)/login/page.tsx`
- افزودن Tabs برای تفکیک ورود مدیران و پرسنل
- پیاده‌سازی فرم ورود مدیران با نام کاربری و رمز عبور
- استفاده از `signIn("password")` به جای `signIn("credentials")`
- پیاده‌سازی فرم ورود پرسنل با کد ملی (تک مرحله‌ای - MVP)
- سازگار با branded layout

### 3. `apps/payroll/middleware.ts` (جدید)
- محافظت از مسیرهای `/dashboard/*` برای مدیران
- محافظت از مسیرهای `/portal/*` برای پرسنل
- بررسی NextAuth token برای مدیران
- بررسی JWT personnel_token برای پرسنل
- ریدایرکت به `/login` در صورت عدم احراز هویت

### 4. `apps/payroll/app/api/auth/[...nextauth]/route.ts`
- اصلاح handler برای App Router
- import مستقیم `NextAuth` و `authOptions`
- export کردن handler به عنوان GET و POST

### 5. `apps/payroll/app/api/auth/personnel/login/route.ts` (جدید)
- ورود مستقیم پرسنل با کد ملی
- بررسی وجود و فعال بودن پرسنل
- صدور JWT token و ست کردن cookie

### 6. حذف فایل‌های اضافی
- `apps/payroll/app/portal/login/page.tsx` حذف شد
- `apps/payroll/proxy.ts` حذف شد (تداخل با middleware.ts)
- تمام کاربران از `/login` استفاده می‌کنند

### 7. تصاویر و assets
- `apps/payroll/public/assets/media/images/2600x1600/1.png` - تصویر برند (حالت روشن)
- `apps/payroll/public/assets/media/images/2600x1600/1-dark.png` - تصویر برند (حالت تاریک)
- `apps/payroll/public/assets/media/app/mini-logo.svg` - لوگوی کوچک
- کپی شده از `vendor/metronic/metronic-tailwind-react-demos/public/media/`

### 8. `apps/payroll/components/ui/avatar.tsx` (جدید)
- کپی از Metronic برای رفع خطای module not found

## جریان کاری

### ورود مدیران
1. کاربر تب "مدیران" را انتخاب می‌کند
2. نام کاربری/ایمیل و رمز عبور را وارد می‌کند
3. signIn("password") فراخوانی می‌شود
4. NextAuth با provider "password" اعتبارسنجی می‌کند
5. در صورت موفقیت: redirect به /dashboard

### ورود پرسنل
1. کاربر تب "پرسنل" را انتخاب می‌کند
2. کد ملی 10 رقمی را وارد می‌کند
3. POST /api/auth/personnel/login → بررسی کد ملی
4. در صورت موفقیت: ست کردن کوکی personnel_token + redirect به /portal/payslips

## امنیت

- **مدیران**: Session-based authentication با NextAuth.js
- **پرسنل**: JWT token با HttpOnly cookie
- **MVP**: ورود با کد ملی (OTP در نسخه بعدی)
- **Middleware**: بررسی احراز هویت در سمت سرور

## متغیرهای محیطی

```env
NEXTAUTH_SECRET=your-secret-key-min-32-chars
NEXTAUTH_URL=http://localhost:3000
PAYROLL_DATABASE_URL=postgresql://...
```

## نکات فنی مهم

1. **Provider ID**: در `@atlas/auth` دو provider تعریف شده:
   - `password`: برای ورود با نام کاربری و رمز عبور
   - `otp`: برای ورود با موبایل و کد OTP

2. **App Router**: NextAuth handler باید در route.ts به صورت `export { handler as GET, handler as POST }` export شود

3. **Cookie naming**: نام کوکی پرسنل `personnel_token` است (با underscore)

4. **Middleware vs Proxy**: Next.js 16 از `middleware.ts` استفاده می‌کند. فایل `proxy.ts` قدیمی باید حذف شود

## طراحی UI

- **Layout**: Branded (دو ستونی)
- **سمت چپ**: فرم ورود با تب‌های مدیران و پرسنل
- **سمت راست**: تصویر برند + لوگو + توضیحات سامانه
- **Responsive**: در موبایل، فرم در بالا و تصویر در پایین نمایش داده می‌شود
- **مرجع**: `vendor/metronic/metronic-tailwind-react-demos/app/(auth)/layouts/branded.tsx`

## نسخه‌های آینده

- **OTP پیامکی**: افزودن احراز هویت دو مرحله‌ای با SMS
- **Rate limiting**: محدودیت تعداد تلاش ورود
- **Audit log**: ثبت تاریخچه ورود و خروج
