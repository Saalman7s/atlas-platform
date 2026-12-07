# ROADMAP — بonyad-roshd

> منبع حقیقت وضعیت فازها همین سند است. `PLAN.md` تصمیمات را نگه می‌دارد و سریع کهنه می‌شود.

## فازها

| فاز | عنوان | وضعیت | توضیح |
|-----|-------|-------|-------|
| ۰ | اسکلت اپ (`apps/bonyad-roshd`) | ✅ انجام‌شده | اسکلت، branding، health route، Prisma schema، generate و build آماده‌اند؛ وضعیت BNY-01 تا 08 در نقشهٔ پیاده‌سازی |
| ۱ | احراز هویت و tenant | 🟡 در جریان | login با `@atlas/auth`؛ عضویت سازمانی و انتخاب امن tenant اضافه شده و در حال تکمیل است |
| ۲ | ماژول hosting (`apps/mizban` → `packages/features/hosting`) | ✅ فاز نخست | قرارداد، scope خالص، role mapping، provider/switcher، gallery و CRUD عضویت در Mizban/Bonyad پیاده شده |
| ۳ | فیچرهای سامانهٔ یکپارچه | 🔴 شروع نشده | جزئیات در پلن بنیاد (بخش «فاز ۱») |
| ۴ | استقرار روی LXC `services` | 🔴 شروع نشده | deploy-kit میزبان، compose، `auto_deploy` |

## کار بعدی (Next)

1. بازبینی migration در پایگاه دادهٔ توسعه با مالک مخزن؛ migration هنوز روی دیتابیس اجرا نشده است.
2. ثبت دو commit جدا روی شاخه‌های اپ و هسته.
3. آماده‌کردن متن PR و push شاخه‌ها در صورت دسترسی remote.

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
