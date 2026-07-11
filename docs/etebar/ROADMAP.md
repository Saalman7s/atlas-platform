# اعتبار — نقشه‌راه (Roadmap)

> منبع اصلی وضعیت پیاده‌سازی: [`tasks/mvp/TASKS.md`](./tasks/mvp/TASKS.md) (بخش «وضعیت کلی پیاده‌سازی»، تأیید شده در برابر کدبیس در ۱۴۰۵/۰۱/۱۸). این سند فقط خلاصه‌ی سطح بالا برای شروع سریع است — برای جزئیات هر تسک به همان فایل مراجعه کنید.

## ✅ تکمیل‌شده

| ماژول | جزئیات |
|---|---|
| معرفی‌نامه (Introductions) | list/create/detail + workflow وضعیت (ACTIVE→USED/EXPIRED/CANCELLED)، در پروفایل پرسنل هم نمایش داده می‌شه |
| پرسنل (Personnel) | CRUD کامل با تب‌های اعتبارات/معرفی‌نامه/اقساط/لاگ |
| اعتبارات (Credits/CreditRequest) | ایجاد، لیست، جزئیات، bulk import |
| درخواست خرید (Purchase Requests) | ایجاد و پیگیری workflow |
| تأمین‌کنندگان (Suppliers) | CRUD کامل |
| قراردادها (Contracts) | لیست و جزئیات (صفحات ویرایش هنوز stub‌اند — پایین را ببینید) |
| اقساط (Installments) | لیست، پیگیری معوقات، API تسویه |
| هزینه‌ها (Expenses) | لیست، ایجاد، جزئیات؛ workflow PENDING→APPROVED→PAID؛ bulk approve/reject + فیلتر persisted |
| i18n و RTL | language switcher و پشتیبانی فارسی/انگلیسی برقرار |
| اصلاحات اعتبارات/اقساط/هزینه‌ها (۱۴ مورد، ۱۴۰۵/۰۴/۱۸) | پرداخت یکجای اقساط، نام ماه واقعی، مبلغ درخواستی قابل‌ویرایش توسط مالی، bulk approve، اکسل مالی اصلاح‌شده، دوره‌ی مالی ۱۰م-به-۱۰م با قفل دستی — همه انجام شد؛ جزئیات در [`tasks/todo/CREDIT_FIXES_2026.md`](./tasks/todo/CREDIT_FIXES_2026.md) |
| ورود/ثبت‌نام پرسنل (OTP + SMS) | ۳ مرحله + اتصال به `@atlas/sms` تکمیل شد — طبق [`features/PERSONNEL_SIGNUP.md`](./features/PERSONNEL_SIGNUP.md) |
| فیچر سهامداران (نسخه‌ی اول) | مدل‌ها، خرید سهم با درگاه Zibal، پنل مدیر — طبق [`features/SHAREHOLDER.md`](./features/SHAREHOLDER.md)؛ گزارش سود و تست merchant واقعی هنوز باز است |
| معرفی‌نامه از دل درخواست خرید | schema (`purchaseRequestId`)، `archive-code.ts`، API صدور، کارت صدور + کارت QR در صفحه‌ی PR، لینک لیست معرفی‌نامه‌ها به PR، صفحه‌ی print با QR — همه در کدبیس تأیید شد (۱۴۰۵/۰۴/۲۱)؛ فقط sync مستندات (`process/02-KHARIDE-ETEBARI.md`, `IMPLEMENTATION_MAP.md`) باقی مانده. جزئیات در [`tasks/todo/INTRO_FROM_PURCHASE_REQUEST.md`](./tasks/todo/INTRO_FROM_PURCHASE_REQUEST.md) |

## 🔲 کار بعدی (به ترتیب اولویت طبق `tasks/mvp/TASKS.md`)

### اولویت ۱ — بلوکرهای فرآیند اصلی
- **Supplier Import UI** — نه صفحه نه API؛ در `features/MODULES.md` هم `planned` مانده. (`TASKS.md` تسک‌های ۲.۱–۲.۶)
- **Payroll Export UI** — خروجی اکسل کسورات حقوق؛ API آماده، UI موجود نیست. (تسک‌های ۳.۱–۳.۶)

### اولویت ۲ — تکمیل ماژول‌های موجود
- **صفحات Edit** — `contracts/[id]/edit`, `credits/[id]/edit`, `expenses/[id]/edit` فقط stub متنی‌اند، فرم واقعی ندارند. (تسک‌های ۴.۱–۴.۳)
- **استانداردسازی تاریخ جلالی** — ۳۲ مورد `toLocaleDateString('fa-IR')` غیراستاندارد در ۱۹ فایل باقی مانده؛ باید با `@atlas/persian-date` جایگزین بشه. (تسک ۷)
- **رفع RTL هدر** — `ChevronRight`→`ChevronLeft` در breadcrumb، `me-auto`→`ms-auto` در اکشن‌های هدر. (تسک‌های ۶.۱، ۶.۳)

### اولویت ۳ — بهبود و گزارشات
- **مدیریت سازمان‌ها** — فقط صفحه‌ی لیست موجوده؛ new/edit/detail وجود ندارند. (تسک‌های ۵.۱–۵.۳)
- **UI تسویه‌ی حقوق (Payroll Settlement)** — API کامل، UI دو-تبی (کسورات حقوق + تسویه‌ی تأمین‌کننده) باقی مانده.
- **گزارشات پیشرفته** — صفحات پایه با KPI card موجودن، نمودار و جداول تفصیلی (تفکیک ماهانه بر اساس تأمین‌کننده، جزئیات پرسنل، تفکیک سود/زیان) باقی مانده. (تسک ۸)
- **کیفیت TypeScript** — ۳ مورد `any`/`as any` باقی‌مانده در `credit-detail.tsx`. (تسک‌های ۱۰.۱–۱۰.۲)

## ⚠️ سند نیازمند sync

- **[`features/MODULES.md`](./features/MODULES.md)** همه‌ی ۱۰ ماژول را هنوز `planned` نشون می‌ده، در حالی که `tasks/mvp/TASKS.md`/`tasks/IMPLEMENTATION_MAP.md` تأیید می‌کنن حدود ۶۰٪ واقعاً پیاده‌سازی شدن. قبل از هر ادعای "این ماژول planned است"، به `TASKS.md` مراجعه کن، نه `MODULES.md`.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۴/۲۱
