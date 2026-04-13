# Changelog

## [Unreleased]

### T1: Introductions Module + Shared Print Core

- ماژول معرفی‌نامه در `etebar` به‌صورت end-to-end تکمیل شد: لیست، آمار، ایجاد، ویرایش، جزئیات، تغییر وضعیت و نمایش در پروفایل پرسنل.
- endpointهای `introductions` برای لیست، آمار، جزئیات، ایجاد، ویرایش، حذف و تغییر وضعیت تکمیل و به UI متصل شدند.
- hook مشترک `use-introductions.ts` و ثابت‌ها/ولیدیشن‌های status و فرم معرفی‌نامه اضافه شدند.
- فرم معرفی‌نامه از روی `CreditRequest` تاییدشده پیاده شد و از ثبت معرفی‌نامه تکراری برای یک درخواست جلوگیری می‌شود.
- صفحه جزئیات معرفی‌نامه با داده واقعی، تاریخ جلالی، وضعیت، مانده مصرف و لینک‌های مرتبط تکمیل شد.
- معرفی‌نامه‌های فعال در صفحه جزئیات پرسنل با لینک مستقیم نمایش داده می‌شوند.
- پکیج هسته‌ای `@atlas/print` برای استفاده مجدد در appهای مختلف اضافه شد.
- این پکیج شامل `PrintDocument`, `PrintSection`, `PrintButton` و util `numberToPersianWords` است.
- نسخه چاپی رسمی معرفی‌نامه در `etebar` با استفاده از `@atlas/print` پیاده شد.
- فیلد `monthlyLimitText` به مدل `Introduction` اضافه شد تا سقف ماهانه به عدد و حروف مطابق `PROJECT_CONTEXT.md` ذخیره و نمایش داده شود.
- اعتبارسنجی انجام‌شده: `pnpm --filter @atlas/database db:generate:etebar`, `pnpm install`, `cd apps/etebar && npx tsc --noEmit`

## [0.1.0] - T1: Project Scaffold

- Initialize Next.js 15 App Router project
- RTL layout with Vazirmatn font
- Auth.js v5 credentials provider stub
- Prisma schema (User, Credit models)
- Docker Compose (dev: app + postgres + redis)
- Docker Compose prod (multi-stage build)
- Docs structure (8 files)

## 2026-03-23

### MVP Backend Reset
- دیتابیس پروژه از صفر و بر اساس `PROJECT_CONTEXT.md` بازطراحی شد.
- مدل‌های اصلی `Organization`, `Personnel`, `Supplier`, `Contract`, `CreditRequest`, `Introduction`, `Installment`, `PayrollExport`, `SupplierImport` اضافه یا اصلاح شدند.
- نوع قرارداد به `FACILITATION` و `ADVERTISING` اصلاح شد و فرمول کارمزد `fixedFee + variableRate% × sales` در گزارش سود و زیان اعمال شد.
- endpointهای اصلی بک‌اند برای `organizations`, `personnel`, `suppliers`, `contracts`, `credits`, `introductions`, `installments`, `payroll-export`, `supplier-import`, `profit-loss` بازنویسی شدند.
- ماژول‌های قدیمی و ناسازگار با MVP مثل `promotions` از مسیر بک‌اند حذف شدند.
- داده seed اولیه برای سازمان پایلوت، ادمین، چند پرسنل، تأمین‌کننده و قرارداد فعال اضافه شد.
- پروژه با `pnpm exec tsc --noEmit`, `pnpm prisma db seed` و `pnpm build` با موفقیت اعتبارسنجی شد.

### Release Notes
- لاگین seed:
  - email: `admin@etebar.local`
  - password: `123456`
- دیتابیس تستی فعلی با `DATABASE_URL=postgresql://etebar:etebar@localhost:5432/etebar` بالا آمده است.
- تنها هشدار باقی‌مانده در build مربوط به CSS قدیمی و deprecation مربوط به `middleware` در Next.js است.
