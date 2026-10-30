# نقشه پیاده‌سازی اعتبار (Etebar Implementation Map)

> **هدف این فایل**: راهنمای سریع برای agent‌ها تا از پیاده‌سازی‌های موجود استفاده کنند و از ساخت مجدد جلوگیری شود.

---

## 📚 مستندات اصلی

| فایل | محتوا | زمان استفاده |
|------|-------|--------------|
| `PROJECT_CONTEXT.md` | معماری کامل، مدل‌های دیتابیس، قوانین کسب‌وکار | **همیشه ابتدای تسک بخوانید** |
| `process/01-TAKHSISE-ETEBAR.md` | فرآیند تخصیص اعتبار (انفرادی/تجمیعی) | کار روی credits، bulk-import |
| `process/02-KHARIDE-ETEBARI.md` | فرآیند خرید اعتباری (درخواست → معرفی‌نامه → قسط) | کار روی purchase-requests، introductions |
| `../../core/AGENT_TEMPLATE.md` | قوانین UI و Metronic (50 خط) | **قبل از هر کار UI بخوانید** |
| `I18N_SETUP.md` | راهنمای i18n و RTL (فارسی/انگلیسی) | پیاده‌سازی چندزبانگی |
| `../../core/TEMPLATE.md` | راهنمای کامل Metronic (1765 خط) | مرجع عمیق UI |

---

## 🏗️ Infrastructure & Core

### ✅ i18n & RTL Support
- `i18n/config.ts` — تنظیمات زبان‌ها (فارسی، انگلیسی)
- `i18n/messages/fa.json` — ترجمه‌های فارسی
- `i18n/messages/en.json` — ترجمه‌های انگلیسی
- `providers/i18n-provider.tsx` — Provider اصلی با RadixDirectionProvider
- `hooks/useTranslation.ts` — Hook های ترجمه
- `components/layouts/header/language-switcher.tsx` — کامپوننت تغییر زبان (آماده استفاده)
- **مستندات**: `docs/etebar/I18N_SETUP.md`

---

## 🗂️ صفحات پیاده‌سازی شده (Implemented Pages)

### ✅ پرسنل (Personnel)
- `app/dashboard/personnel/page.tsx` — لیست پرسنل با جدول (شامل کاردهای آماری: کل پرسنل، پرسنل فعال، اعتبار تأیید‌شده، اعضای تعاونی)
- `app/dashboard/personnel/[id]/layout.tsx` — Layout با tabs و UserHero
- `app/dashboard/personnel/[id]/page.tsx` — تب پروفایل
- `app/dashboard/personnel/[id]/credits/page.tsx` — تب اعتبارات
- `app/dashboard/personnel/[id]/introductions/page.tsx` — تب معرفی‌نامه‌ها
- `app/dashboard/personnel/[id]/installments/page.tsx` — تب اقساط
- `app/dashboard/personnel/[id]/logs/page.tsx` — تب لاگ‌ها
- `app/dashboard/personnel/[id]/components/personnel-context.tsx` — Context provider
- `app/dashboard/personnel/create/page.tsx` — افزودن پرسنل جدید
- `app/dashboard/personnel/[id]/page.tsx` — جزئیات پرسنل (تب‌ها)
- `app/dashboard/personnel/[id]/edit/page.tsx` — ویرایش پرسنل

### ✅ اعتبارات (Credits)
- `app/dashboard/credits/page.tsx` — لیست اعتبارات
- `app/dashboard/credits/new/page.tsx` — تخصیص اعتبار انفرادی
- `app/dashboard/credits/[id]/page.tsx` — جزئیات اعتبار
- `app/dashboard/credits/[id]/edit/page.tsx` — ویرایش اعتبار
- `app/dashboard/credits/report/page.tsx` — گزارش مصرف اعتبار
- `app/dashboard/credits/bulk-import/page.tsx` — ورود تجمیعی Excel
- `app/dashboard/credits/bulk-import/history/page.tsx` — تاریخچه ورودی‌ها
- `app/dashboard/credits/bulk-import/[id]/page.tsx` — جزئیات یک ورودی

### ✅ درخواست‌های خرید (Purchase Requests)
- `app/dashboard/purchase-requests/page.tsx` — لیست درخواست‌ها
- `app/dashboard/purchase-requests/new/page.tsx` — درخواست جدید
- `app/dashboard/purchase-requests/[id]/page.tsx` — جزئیات درخواست

### ✅ معرفی‌نامه‌ها (Introductions)
- `app/dashboard/introductions/page.tsx` — لیست معرفی‌نامه‌ها
- `app/dashboard/introductions/new/page.tsx` — صدور معرفی‌نامه جدید
- `app/dashboard/introductions/[id]/page.tsx` — جزئیات معرفی‌نامه

### ✅ اقساط (Installments)
- `app/dashboard/installments/page.tsx` — لیست اقساط
- `app/dashboard/installments/overdue/page.tsx` — اقساط معوق
- `app/dashboard/installments/[id]/page.tsx` — جزئیات قسط

### ✅ فروشگاه‌ها (Suppliers)
- `app/dashboard/suppliers/page.tsx` — لیست فروشگاه‌ها
- `app/dashboard/suppliers/create/page.tsx` — افزودن فروشگاه
- `app/dashboard/suppliers/[id]/page.tsx` — جزئیات فروشگاه
- `app/dashboard/suppliers/[id]/edit/page.tsx` — ویرایش فروشگاه

### ✅ قراردادها (Contracts)
- `app/dashboard/contracts/page.tsx` — لیست قراردادها
- `app/dashboard/contracts/new/page.tsx` — قرارداد جدید
- `app/dashboard/contracts/[id]/page.tsx` — جزئیات قرارداد
- `app/dashboard/contracts/report/page.tsx` — گزارش قراردادها

### ✅ تبلیغات (Promotions)
- `app/dashboard/promotions/page.tsx` — لیست تبلیغات
- `app/dashboard/promotions/new/page.tsx` — تبلیغ جدید
- `app/dashboard/promotions/[id]/page.tsx` — جزئیات تبلیغ
- `app/dashboard/promotions/[id]/edit/page.tsx` — ویرایش تبلیغ

### ✅ هزینه‌ها (Expenses)
- `app/dashboard/expenses/page.tsx` — لیست هزینه‌ها
- `app/dashboard/expenses/new/page.tsx` — هزینه جدید
- `app/dashboard/expenses/[id]/page.tsx` — جزئیات هزینه
- `app/dashboard/expenses/[id]/edit/page.tsx` — ویرایش هزینه

### ✅ سازمان‌ها (Organizations)
- `app/dashboard/organizations/page.tsx` — لیست سازمان‌ها
- `app/dashboard/organization/settings/page.tsx` — تنظیمات سازمان

### ✅ سهام من v2 (my-shares-v2)
- دروازهٔ پرداخت: `getShareEligibility` (`lib/personnel/share-eligibility.ts`) با دلیل `PROFILE_NOT_CONFIRMED`؛ احراز کامل زحل برای خرید همیشه الزامی است.
- `POST /api/shares/confirm-profile` — تأیید پروفایل توسط خود عضو (داخل `BuySharesDialog`، پیش از درگاه)؛ ستون‌های `Personnel.profileConfirmedAt` / `profileConfirmedHash`.
- `computeProfileHash` در `lib/personnel/profile-confirmation.ts` — اثر انگشت پروفایل؛ هر تغییر فیلد تأیید را باطل می‌کند.

### ✅ گزارشات (Reports)
- `app/dashboard/reports/financial/page.tsx` — گزارش مالی
- `app/dashboard/reports/profit-loss/page.tsx` — سود و زیان
- `app/dashboard/profit-loss/page.tsx` — سود و زیان (مسیر جایگزین)

### ✅ سیستم (System)
- `app/dashboard/users/page.tsx` — کاربران سیستم
- `app/dashboard/logs/page.tsx` — لاگ فعالیت‌ها
- `app/dashboard/settings/page.tsx` — تنظیمات سیستم (گروه‌ها: عمومی، اعتبارات، احراز هویت، سهام، مهلت ثبت‌نام/خرید ETB-M5، سامانه اعتبار ETB-M7)
- `lib/credit-module/**` — کلید `creditModule.enabled`، `isCreditLockedFor`، `landingCreditAction`، متن «به‌زودی» (`features/CREDIT_MODULE.md`)
- `app/dashboard/{credits,purchase-requests,introductions,introduction-requests,installments,settlements,suppliers,contracts,promotions}/layout.tsx` — قفل «به‌زودی» صفحه‌ها (۹ فایل)
- `app/dashboard/settings/_components/credit-module-form.tsx` — تب «سامانه اعتبار»؛ `components/providers/credit-module-provider.tsx` — مقدار کلید برای سایدبار
- `app/dashboard/profile/page.tsx` — پروفایل کاربر
- `app/(landing)/components/session/**` — جزیره‌های نشست لندینگ (هدر/هیرو؛ landing-session، مکانیزم: `docs/core/auth/SESSION_AREA.md`)
- `app/api/session/landing/route.ts` — endpoint ی `no-store` ی جزیره‌ها (`SessionAreaEnvelope<LandingShareState>`)
- `app/dashboard/personnel/registration-approvals/page.tsx` — صف تأیید ثبت‌نام خارج از فهرست (registration-v2)
- `app/api/personnel/registration-approvals/` — API صف تأیید (`route.ts` + `[id]`)
- `app/dashboard/settings/_components/registration-settings-form.tsx` — تنظیمات ثبت‌نام (`registration.allowOffRoster` / `offRosterApproval`)
- `lib/settings/off-roster-registration.ts` — خواندن تنظیم ثبت‌نام خارج از فهرست
- `app/(auth)/register/personnel/{step-1,step-2,step-3,success}` — فرم واحد سه‌فیلدی ثبت‌نام؛ مسیرهای خودثبت‌نامی بازنشسته و ورود با OTP و ثبت‌نام عمومی قدیمی حذف شدند (به `IDENTITY_VERIFICATION.md` §۷.۴ بنگرید)
- `app/dashboard/notifications/page.tsx` — اعلان‌ها

---

## 🎯 فلوچارت فرآیندها

### فرآیند تخصیص اعتبار (مسیر الف)
```
پرسنل/مالی → ثبت درخواست (CreditRequest) → تأیید مدیر مالی → 
Personnel.monthlyLimit به‌روز می‌شود
```
**مدل‌ها**: `CreditRequest`, `Personnel`  
**صفحات**: `credits/new`, `credits/bulk-import`  
**جزئیات**: `process/01-TAKHSISE-ETEBAR.md`

### فرآیند خرید اعتباری (مسیر ب)
```
پرسنل → درخواست خرید (PurchaseRequest) → تأیید اپراتور → 
صدور معرفی‌نامه (Introduction) → خرید از فروشگاه → 
ثبت فاکتور → ایجاد اقساط (Installment)
```
**مدل‌ها**: `PurchaseRequest`, `Introduction`, `Installment`  
**صفحات**: `purchase-requests/new`, `introductions/new`, `installments`  
**جزئیات**: `process/02-KHARIDE-ETEBARI.md`

---

## ⚠️ صفحات اضافی (نیاز به بررسی)

این صفحات پیاده‌سازی شده‌اند ولی در منوی سایدبار نیستند و در مدل دیتابیس یا فرآیندهای اصلی ارجاع نشده‌اند:

- `app/dashboard/introduction-requests/` — مدل `IntroductionRequest` در schema وجود ندارد
  - احتمالاً اشتباهی ساخته شده
  - فرآیند اصلی: `PurchaseRequest` → `Introduction` (بدون مرحله جداگانه)
  - **توصیه**: حذف یا ادغام با `purchase-requests`


---

## ⚠️ قوانین مهم برای Agent‌ها

### 1. قبل از ساخت صفحه جدید
```bash
# چک کنید صفحه وجود دارد یا نه
find apps/etebar/app/dashboard -name "page.tsx" | grep <feature-name>
```

### 2. قبل از کار روی UI
- **حتماً** `docs/core/AGENT_TEMPLATE.md` را بخوانید (50 خط)
- از Metronic reference استفاده کنید (جدول در AGENT_TEMPLATE.md)
- هیچ‌وقت Button variant `success` یا `warning` استفاده نکنید (فقط Badge دارد)

### 3. قبل از تغییر مدل دیتابیس
- `PROJECT_CONTEXT.md` بخش 3 (Data Models) را بخوانید
- Schema canonical: `packages/core/database/prisma/etebar/schema.prisma`
- بعد از تغییر: `pnpm --filter @atlas/database db:generate:etebar`

### 4. تاریخ‌ها
- **همیشه** Jalali: `import { toJalali } from '@atlas/persian-date'`
- **هیچ‌وقت** `toLocaleDateString('fa-IR')` استفاده نکنید

### 5. فرم‌ها
- `react-hook-form` + `zod`
- تایپ `useForm<CreateValues>` با create schema (نه union type)
- هیچ‌وقت `register('field' as any)` ننویسید

---

## 🔍 جستجوی سریع

### یافتن کامپوننت مشابه
```bash
# مثال: پیدا کردن صفحات لیست
find apps/etebar/app/dashboard -name "page.tsx" -path "*/dashboard/*/page.tsx" | head -10

# مثال: پیدا کردن فرم‌های ایجاد
find apps/etebar/app/dashboard -path "*/new/page.tsx"
```

### چک کردن منوی سایدبار
```bash
cat apps/etebar/config/menu.ts
```

---

## 📦 کامپوننت‌های مشترک

### UI Components (Metronic)
- مسیر: `apps/etebar/components/ui/`
- اگر کامپوننت نیست: کپی از `vendor/metronic/metronic-tailwind-react-demos/components/`

### Layout Components
- Header: `components/layouts/header/`
- Sidebar: `components/layouts/sidebar/`
- Footer: `components/layouts/footer/`

### Form Components
- JalaliDatePicker: `components/ui/jalali-date-picker.tsx`
- Form fields: `components/ui/form.tsx` (shadcn/ui)

---

## 🚀 دستورات مفید

```bash
# اجرای dev server
pnpm dev:etebar

# تایپ‌چک
cd apps/etebar && npx tsc --noEmit

# Prisma generate
pnpm --filter @atlas/database db:generate:etebar

# Prisma push (dev)
pnpm --filter @atlas/database db:push:etebar
```

---

**یادآوری نهایی**: این فایل فقط نقشه است. برای جزئیات کامل به `PROJECT_CONTEXT.md` و فایل‌های `process/` مراجعه کنید.
