# فیش حقوقی — نقشه‌راه (Roadmap)

> ⚠️ **نکته‌ی مهم درباره‌ی این اپ:** [`tasks/MVP_PLAN.md`](./tasks/MVP_PLAN.md) لیست تسک‌های ۱.۱–۲.۲ (RTL، تغییر لاگین به کد ملی، فرم‌های ایجاد پیمان/پرسنل) را «High Priority» و باز نشون می‌ده، ولی اسناد جدیدتر (`tasks/todo/PHASE2_COMPLETE.md`، `tasks/TASK3_COMPLETED.md` مورخ ۲۰۲۵-۰۱-۳۱، `tasks/todo/SESSION3_PROGRESS.md`) کارهای خیلی جلوتری رو تکمیل‌شده نشون می‌دن. **قبل از شروع کار، اول [`tasks/V2.md`](./tasks/V2.md) و `todo/SESSION3_PROGRESS.md` رو چک کن، نه `MVP_PLAN.md` رو** — مشخص نیست تسک‌های MVP واقعاً رها شدن یا در قالب V2 دوباره‌کاری شدن؛ این تناقض هنوز حل نشده.

## ✅ تکمیل‌شده

| فیچر | جزئیات | سند |
|---|---|---|
| API/دیتابیس پایه‌ی MVP | CRUD کامل قرارداد/پیمان، پرسنل، حقوق ماهانه، اقلام حقوق، OTP، دسترسی پورتال | `tasks/IMPLEMENTATION_MAP.md` |
| Bulk Import پرسنل با اکسل | آپلود → تشخیص ستون → mapping → پردازش با حالت CREATE/UPDATE/UPSERT | `tasks/BULK_IMPORT_UI_TODO.md`، `tasks/V2.md` تسک ۸ |
| Import چند-شیتی (Task 3) | Column mapping پویا، fuzzy matching پرسنل، ساخت خودکار پرسنل | `tasks/TASK3_COMPLETED.md` (۲۰۲۵-۰۱-۳۱) |
| Import تصویری حقوق (Task 2E) | استخراج ZIP، ردیابی فایل‌های ناهم‌خوان، قواعد نمایش | `tasks/V2.md` تسک 2E، `tasks/todo/PHASE2_COMPLETE.md` |
| بک‌اند مدیریت ستون سفارشی | مدل `PayrollColumnConfig`، نمایش per-MonthlyPayroll، API | `tasks/todo/PHASE2_COMPLETE.md`، `tasks/todo/SESSION3_PROGRESS.md` (۸۵٪ تکمیل) |
| لاگین پورتال + OTP | فعال ولی هنوز با موبایل (تغییر به کد ملی هنوز پابرجاست — پایین را ببینید) | `tasks/MVP_PLAN.md` |
| حذف فیش یک پرسنل / کل دوره | `DELETE /api/payroll-items/[id]`، UI با دیالوگ تأیید، فقط در `draft` | `CHANGELOG.md` [2026-08-22] |
| افزودن پرسنل به ماه موجود | `POST /api/payroll-items`، دیالوگ انتخاب پرسنل + فیلدهای مالی، فقط در `draft` | `CHANGELOG.md` [2026-08-22] |
| ویرایش ماه/سال دوره | `PATCH /api/monthly-payroll/[id]` با بررسی یکتایی، فقط در `draft` | `CHANGELOG.md` [2026-08-22] |
| برگشت به پیش‌نویس | تغییر وضعیت از `finalized`/`paid` به `draft` از پنل عملیات | `CHANGELOG.md` [2026-08-22] |

## 🔲 کار بعدی

### در حال انجام / نزدیک به اتمام
- **UI ستون‌های سفارشی** — `getCellValue` integration + ذخیره‌ی فیلد سفارشی در metadata؛ طبق `SESSION3_PROGRESS.md` حدود ۱۵٪ کار UI باقی مانده، آماده‌ی تست فاز ۱.

### باز (طبق `tasks/V2.md`)
- **اعتبارسنجی تکراری نبودن سال-ماه** — چک API قبل از ایجاد `MonthlyPayroll` جدید (تسک 4C)
- **نمایش جمع گازکارت** — هم در فیش پرسنل هم در پنل مدیریت (تسک‌های 5B, 5C)
- **حذف نرم پرسنل (Soft Delete)** — فیلد `deletedAt`، API، دکمه‌ی UI (تسک‌های 6A–6C)
- **گرد کردن مبالغ** — گرد کردن به پایین برای مبالغ زیر هزار ریال در خلاصه‌ی مالی (تسک ۷)

### باز (طبق `tasks/MVP_PLAN.md` — وضعیت واقعی نامشخص، بالا را ببینید)
- رفع خطای SettingsProvider، RTL و Dark Mode، تغییر لاگین پورتال به کد ملی، صفحه‌ی ایجاد پیمان/پرسنل جدید.

## ⚠️ اسناد نیازمند بررسی/sync

- `tasks/MVP_PLAN.md` در برابر `tasks/V2.md`/`todo/*_COMPLETE.md` — قبل از فرض «این تسک هنوز باز است»، هر دو رو چک کن (بالا را ببین).

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۰۱
