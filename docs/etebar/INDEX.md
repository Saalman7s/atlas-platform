# اعتبار — فهرست مستندات

## 📖 شروع سریع

- **تازه وارد شدید؟** → [`README.md`](./README.md)
- **آخرین وضعیت و کار بعدی؟** → [`ROADMAP.md`](./ROADMAP.md)
- **زمینه پروژه و تصمیمات؟** → [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md)
- **می‌خواهید deploy کنید؟** → [`deployment/CHECKLIST.md`](./deployment/CHECKLIST.md)
- **معماری سیستم؟** → [`architecture/OVERVIEW.md`](./architecture/OVERVIEW.md)
- **کار با Prisma migrations؟** → مرجع مشترک همه اپ‌ها: [`../core/DATABASE_MIGRATIONS.md`](../core/DATABASE_MIGRATIONS.md)

## 📁 ساختار مستندات

### 🎯 ریشه

| فایل | توضیح |
|------|-------|
| [`README.md`](./README.md) | معرفی، tech stack، شروع سریع |
| [`ROADMAP.md`](./ROADMAP.md) | خلاصه‌ی وضعیت پیاده‌سازی: تکمیل‌شده و کار بعدی |
| [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md) | زمینه و تصمیمات پروژه |
| [`CHANGELOG.md`](./CHANGELOG.md) | تاریخچه تغییرات |
| [`CONTRIBUTING.md`](./CONTRIBUTING.md) | راهنمای مشارکت |
| [`process/`](./process/) | فرآیندهای عملیاتی (تخصیص اعتبار، خرید اعتباری) |
| [`file-samples/`](./file-samples/) | نمونه فایل‌های اکسل/ورد مرجع |

### 🏗️ architecture/ — معماری و دیتابیس

| فایل | توضیح |
|------|-------|
| [`OVERVIEW.md`](./architecture/OVERVIEW.md) | معماری کامل |
| [`API.md`](./architecture/API.md) | API endpoints |
| [`API_AUTHORIZATION.md`](./architecture/API_AUTHORIZATION.md) | احراز هویت و مجوزها |
| [`DATABASE.md`](./architecture/DATABASE.md) | مدل داده اعتبار |
| [`DATABASE_FIX_SUMMARY.md`](./architecture/DATABASE_FIX_SUMMARY.md) | خلاصه اصلاحات دیتابیس |

> برای workflow عمومی migration (مشترک بین همه اپ‌ها) → [`docs/core/DATABASE_MIGRATIONS.md`](../core/DATABASE_MIGRATIONS.md)

### 🚀 deployment/

| فایل | توضیح |
|------|-------|
| [`CHECKLIST.md`](./deployment/CHECKLIST.md) | چک‌لیست استقرار |

### 🎨 features/

| فایل | توضیح |
|------|-------|
| [`BULK_IMPORT.md`](./features/BULK_IMPORT.md) | ایمپورت گروهی |
| [`PAYMENT_FLEXIBILITY_SUMMARY.md`](./features/PAYMENT_FLEXIBILITY_SUMMARY.md) | انعطاف‌پذیری پرداخت |
| [`PAYMENT_FLEXIBILITY_TEST.md`](./features/PAYMENT_FLEXIBILITY_TEST.md) | تست انعطاف‌پذیری پرداخت |
| [`PAYMENT_RECEIPT.md`](./features/PAYMENT_RECEIPT.md) | فیش پرداختی تصویری خرید سهم |
| [`PERSONNEL_SIGNUP.md`](./features/PERSONNEL_SIGNUP.md) | ثبت‌نام پرسنل (تکمیل شد) |
| [`SHAREHOLDER.md`](./features/SHAREHOLDER.md) | فیچر سهامداران — نسخه‌ی اول پیاده شد |
| [`SHAREHOLDER_REGISTER.md`](./features/SHAREHOLDER_REGISTER.md) | دفتر سهامداران: شمارهٔ عضویت/مسلسل، تأیید مدیر، استعلام دسته‌ای، خروجی اتاق تعاون — طرح پیاده‌سازی |
| [`MODULES.md`](./features/MODULES.md) | ماژول‌های سیستم |
| [`I18N_SETUP.md`](./features/I18N_SETUP.md) | تنظیمات چندزبانه |
| [`BALANCE_SHEET_GROWTH.md`](./BALANCE_SHEET_GROWTH.md) | رشد ترازنامه — منبع xlsx، به‌روزرسانی dev/prod، SQL upsert |

### 📋 tasks/ — تسک‌ها و برنامه‌ریزی

| فایل | توضیح |
|------|-------|
| [`FRONTEND_TASKS.md`](./tasks/FRONTEND_TASKS.md) | تسک‌های فرانت‌اند |
| [`IMPLEMENTATION_MAP.md`](./tasks/IMPLEMENTATION_MAP.md) | نقشه پیاده‌سازی |
| [`IMPLEMENTATION_AUDIT_REPORT.md`](./tasks/IMPLEMENTATION_AUDIT_REPORT.md) | گزارش ممیزی پیاده‌سازی |
| [`mvp/`](./tasks/mvp/) | تسک‌های MVP |
| [`todo/`](./tasks/todo/) | کارهای باقی‌مانده |
| [`todo/CREDIT_FIXES_2026.md`](./tasks/todo/CREDIT_FIXES_2026.md) | اصلاحات/امکانات جدید اعتبارات-اقساط-هزینه‌ها (۱۴۰۵/۰۴/۱۸) |
| [`etb-m28-sms/`](./tasks/etb-m28-sms/) | پیامک: تنظیمات پنل، قالب‌ها و کمپین ارسال انبوه (ETB-M28) |

### 📝 notes/ — یادداشت‌های incident

| فایل | توضیح |
|------|-------|
| [`chunks_404.md`](./notes/chunks_404.md) | مشکل chunk 404 |
| [`REVENUE_TRACKING_ISSUE.md`](./notes/REVENUE_TRACKING_ISSUE.md) | مشکل ردیابی درآمد |

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۴/۱۸
