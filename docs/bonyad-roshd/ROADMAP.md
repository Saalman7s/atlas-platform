# ROADMAP — بonyad-roshd

> منبع حقیقت وضعیت فازها همین سند است. `PLAN.md` تصمیمات را نگه می‌دارد و سریع کهنه می‌شود.

## فازها

| فاز | عنوان | وضعیت | توضیح |
|-----|-------|-------|-------|
| ۰ | اسکلت اپ (`apps/bonyad-roshd`) | ✅ انجام‌شده | اسکلت، branding، health route، Prisma schema، generate و build آماده‌اند؛ وضعیت BNY-01 تا 08 در نقشهٔ پیاده‌سازی |
| ۱ | احراز هویت و tenant | 🟡 در جریان | login، عضویت سازمانی، انتخاب امن tenant و صفحهٔ اعضا آماده؛ اعتبارسنجی migration در DB توسعه باقی است |
| ۲ | ماژول hosting (`apps/mizban` → `packages/features/hosting`) | ✅ فاز نخست | قرارداد، scope خالص، role mapping، provider/switcher، gallery و CRUD عضویت در Mizban/Bonyad پیاده شده |
| ۳ | فیچرهای سامانهٔ یکپارچه | 🔴 شروع نشده | نیازهای دامنه باید از سند مرجع بنیاد در مخزن عملیات استخراج شوند |
| ۴ | استقرار روی LXC `services` | 🔴 شروع نشده | deploy-kit میزبان، compose، `auto_deploy` |

## کار بعدی (Next)

- ✅ تکمیل پوستهٔ موبایل مطابق تصمیم Q7: bottom-nav و مسیر مستقل مدیریت اعضا (`/dashboard/members`).
- بعد از فراهم‌شدن دسترسی/برنامهٔ DB، migration افزایشی روی پایگاه دادهٔ توسعه اعمال و عضویت‌های backfill شده بازبینی شود؛ migration در این مرحله روی DB اجرا نشده است.
- قدم بعدی توسعه: استخراج نیازهای دامنه از سند مرجع بنیاد در مخزن عملیات و تبدیل آن‌ها به کارت‌های پیاده‌سازی. جزئیات آن سند در این مخزن موجود نیست، پس قابلیت دامنه‌ای را حدس نمی‌زنیم.
- دو شاخهٔ پیاده‌سازی hosting و schema آمادهٔ PR هستند؛ PRها را مالک مخزن باز می‌کند.

## وابستگی‌ها / مسدودکننده‌ها

- ✅ Q1: multi-tenant مثل mizban (شناسهٔ مستأجر bonyad-roshd)
- ✅ Q2: نام تجاری ثبت نشده؛ شناسهٔ `bonyad-roshd` ثابت
- ✅ Q3: پورت dev = `3021`
- ✅ Q4: فاز ۱ = hosting + auth + tenant + Metronic shell + Prisma schema
- ✅ Q5: auth = `@atlas/auth` (هسته)
- ✅ Q6: استقرار = LXC `services` (compose dir `/opt/atlas/bonyad-roshd`)
- ✅ Q7: bottom-nav از `apps/vakil-yar` در فاز ۱

## مانع مشخص

تغییر schema در شاخهٔ مستقل هسته انجام شده و migration برای ایجاد/همگام‌سازی عضویت‌ها افزوده شده است. `User.organizationId` حفظ شده تا کد فعلی سازگار بماند.
```
