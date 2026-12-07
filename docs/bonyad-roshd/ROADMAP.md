# ROADMAP — بonyad-roshd

> منبع حقیقت وضعیت فازها همین سند است. `PLAN.md` تصمیمات را نگه می‌دارد و سریع کهنه می‌شود.

## فازها

| فاز | عنوان | وضعیت | توضیح |
|-----|-------|-------|-------|
| ۰ | اسکلت اپ (`apps/bonyad-roshd`) | ✅ انجام‌شده | اسکلت، branding، health route، Prisma schema، generate و build آماده‌اند؛ وضعیت BNY-01 تا 08 در نقشهٔ پیاده‌سازی |
| ۱ | احراز هویت و tenant | ✅ انجام‌شده در توسعه | login، عضویت سازمانی، انتخاب امن tenant، پوستهٔ موبایل و مدیریت اعضا آماده؛ migration روی DB توسعه اجرا و backfill بررسی شد |
| ۲ | ماژول hosting (`apps/mizban` → `packages/features/hosting`) | ✅ فاز نخست | قرارداد، scope خالص، role mapping، provider/switcher، gallery و CRUD عضویت در Mizban/Bonyad پیاده شده |
| ۳ | فیچرهای سامانهٔ یکپارچه | 🟡 شروع شده | نخستین جریان دامنه: ثبت‌نام پایه، درخواست عضویت/امکانات ویژه و مسیر اعتکاف؛ دامنه‌های بعدی از سند مرجع استخراج می‌شوند |
| ۳.۱ | ماژول **رشدانه+** | ✅ انجام‌شده | مسیرهای رشد، گام‌ها و امتیاز، باشگاه‌های جامعه و فهرست اعضا؛ API و صفحه‌های `/dashboard/growth/*`؛ پیوند با دادهٔ دوره/میهمان/خادم میزبان — [`features/roshdaneh-plus.md`](./features/roshdaneh-plus.md) |
| ۴ | استقرار روی LXC `services` | 🔴 شروع نشده | deploy-kit میزبان، compose، `auto_deploy` |

## کار بعدی (Next)

- ✅ پوستهٔ داشبورد با اپ میزبان هم‌تراز شد (سایدبار ثابت Metronic، هدر با breadcrumb و منوی کاربر، فوتر) و ناوبری «رشدانه+» بالای منو قرار گرفت.
- ✅ ماژول رشدانه+ (مسیر رشد، باشگاه، جامعه) با migration `20261207214440_add_roshdaneh_plus` اضافه شد.
- ✅ تکمیل پوستهٔ موبایل مطابق تصمیم Q7: bottom-nav و مسیر مستقل مدیریت اعضا (`/dashboard/members`).
- ✅ migration `20261207090000_add_organization_memberships` روی DB توسعهٔ `bonyad_roshd_db` اجرا و در Prisma ثبت شد؛ یک سازمان، یک کاربر و یک عضویت ADMIN پس از backfill تأیید شد.
- گام کدنویسی بعدی: استخراج نیازهای دامنه از سند مرجع بنیاد در مخزن عملیات و تبدیل آن‌ها به کارت‌ها. checkout آن مخزن/سند در این محیط پیدا نشد؛ تا دسترسی به سند، دامنهٔ جدید حدس زده نمی‌شود.
- ✅ جریان ثبت‌نام دومرحله‌ای اضافه شد؛ جزئیات و مرزهای داده در [`registration/PLAN.md`](./registration/PLAN.md) آمده است. migration توسعه اعمال و client تولید شد؛ typecheck/build اپ موفق.
- شاخه‌های hosting و schema آمادهٔ PR هستند؛ PRها را مالک مخزن باز می‌کند.

## وابستگی‌ها / مسدودکننده‌ها

- ✅ Q1: multi-tenant مثل mizban (شناسهٔ مستأجر bonyad-roshd)
- ✅ Q2: نام تجاری ثبت نشده؛ شناسهٔ `bonyad-roshd` ثابت
- ✅ Q3: پورت dev = `3021`
- ✅ Q4: فاز ۱ = hosting + auth + tenant + Metronic shell + Prisma schema
- ✅ Q5: auth = `@atlas/auth` (هسته)
- ✅ Q6: استقرار = LXC `services` (compose dir `/opt/atlas/bonyad-roshd`)
- ✅ Q7: bottom-nav از `apps/vakil-yar` در فاز ۱

## مانع مشخص

تغییر schema در شاخهٔ مستقل هسته انجام شده و migration روی DB توسعه اعمال و backfill آن بررسی شده است. `User.organizationId` حفظ شده تا کد فعلی سازگار بماند. سند نیازمندی‌های دامنه در checkout فعلی موجود نیست.
```
