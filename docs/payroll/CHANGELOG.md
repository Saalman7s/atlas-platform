# Changelog - Payroll App

## [2026-08-22] - مدیریت دوره‌های حقوقی (حذف، ویرایش، افزودن پرسنل)

### Added
- **افزودن پرسنل به ماه موجود** (`POST /api/payroll-items`): امکان اضافه‌کردن یک نفر به دوره‌ی حقوقی که قبلاً ایجاد شده — بدون نیاز به حذف و بارگذاری مجدد کل ماه
  - در حالت اکسل: فیلدهای روزکاری، خالص پرداختی، کل دریافتی و کسورات
  - در حالت تصویر: پرسنل اضافه می‌شود و تصویر فیش را بعداً می‌توان آپلود کرد
  - بررسی تکراری‌نبودن: اگر پرسنل قبلاً در همان ماه ثبت شده باشد خطای `409` برمی‌گرداند
  - فقط در وضعیت `draft`
- **حذف فیش یک پرسنل** (`DELETE /api/payroll-items/[id]`): حذف فیش حقوقی یک نفر از یک دوره، بدون تأثیر بر بقیه
  - فقط در وضعیت `draft`، با دیالوگ تأیید در UI
- **برگشت به پیش‌نویس**: دکمه‌ی «برگشت به پیش‌نویس» برای ماه‌های `finalized` یا `paid` در پنل عملیات
- **کامپوننت `AddPersonnelDialog`**: دیالوگ اختصاصی برای افزودن پرسنل به ماه موجود

### Changed
- **`PATCH /api/monthly-payroll/[id]`**: گسترش برای پشتیبانی از:
  - تغییر وضعیت به `draft` (برگشت از finalized/paid)
  - ویرایش `month` و `year` با بررسی یکتایی `(contractId, month, year)`؛ فقط در وضعیت `draft`
- **`payroll-actions.tsx`**: افزودن کارت «منطقه خطر» با دکمه‌ی «حذف دوره»، دکمه‌ی «برگشت به پیش‌نویس» و دکمه‌ی «ویرایش ماه/سال» — همه با دیالوگ تأیید
- **`payroll-items-table.tsx`**: ستون عملیات (آیکون سطل زباله) برای حذف هر ردیف + دکمه‌ی «افزودن پرسنل» در toolbar — هر دو فقط در وضعیت `draft` نمایش داده می‌شوند

### Rules / Constraints
- حذف دوره / حذف فیش / ویرایش ماه: **فقط در وضعیت `draft`**
- برگشت به draft: برای `finalized` و `paid` مجاز است
- ویرایش ماه/سال: بررسی `unique` روی `(contractId, month, year)` — جلوگیری از تکراری‌شدن

---

## [2025-06-01] - Auth & Personnel Improvements

### Changed
- **Personnel Form**: فیلدهای `mobile` و `joinDate` اختیاری شدند
  - حذف ستاره اجباری (*) از Label‌ها
  - اضافه شدن برچسب "(اختیاری)" به فیلدها
  - Schema validation به‌روز شد: `.optional().or(z.literal(''))`
- **Personnel API**: فیلدهای `mobile` و `joinDate` در validation اجباری نیستند
  - اگر mobile خالی باشد، `null` ذخیره می‌شود
  - اگر joinDate خالی باشد، `null` ذخیره می‌شود
  - اگر mobile وارد شد، فرمت آن (09xxxxxxxxx) چک می‌شود
- **OTP API**: بررسی وجود mobile قبل از ارسال پیامک با خطای `MOBILE_NOT_REGISTERED`

## [Unreleased] - 2025-04-25

### Added
- **Image-Based Payslips**: امکان آپلود تصویر فیش حقوقی به جای داده‌های محاسباتی
  - افزودن فیلد `imageUrl` به مدل `PayrollItem`
  - افزودن دکمه "آپلود دسته‌ای تصویر" در صفحه حقوق ماهانه
  - کامپوننت `BulkImageUploadSheet` برای آپلود دسته‌ای تصاویر/PDF
  - تشخیص خودکار پرسنل از نام فایل (کد ملی یا کد پرسنلی)
  - API endpoint: `/api/payroll-items/bulk-image-upload`
  - نمایش شرطی: اگر `imageUrl` موجود باشد تصویر نمایش داده می‌شود، در غیر این صورت جدول محاسباتی

### Changed
- **PayrollItem Detail Page**: نمایش شرطی تصویر یا جدول بر اساس `imageUrl`
- **PayrollItem Print Page**: پشتیبانی از چاپ تصویر فیش حقوقی
- **Personnel Page**: حذف لینک به سیستم قدیمی Payslip از منوی عملیات

### Removed
- **Old Payslip System**: حذف منوی "سیستم قدیمی" از sidebar
  - منطق Payslip به طور کامل در PayrollItem ادغام شد
  - سیستم جدید بر پایه اکسل است با قابلیت آپلود تصویر برای موارد خاص

### Fixed
- **Hydration Mismatch**: رفع خطای hydration در Radix UI components
  - افزودن `suppressHydrationWarning` به Sidebar و AccordionMenu
  - افزودن `suppressHydrationWarning` به DropdownMenu در HeaderUserMenu
  - افزودن `suppressHydrationWarning` به DropdownMenu در LanguageSwitcher
  - خطای hydration ناشی از ID های تصادفی Radix UI حل شد

### Added
- **i18n System**: پیاده‌سازی کامل سیستم چندزبانه مترونیک
  - افزودن `I18nProvider` با پشتیبانی کامل RTL
  - افزودن `RadixDirectionProvider` برای کامپوننت‌های Radix UI
  - افزودن فایل ترجمه فارسی (`i18n/messages/fa.json`)
  - افزودن `useTranslation` و `useTypedTranslation` hooks
  - افزودن `formatDate`, `formatDateTime`, `formatTime`, `formatMoney` utilities
  - افزودن کامپوننت `LanguageSwitcher` در header
  - پشتیبانی از سه زبان: فارسی (پیش‌فرض)، انگلیسی، عربی

- **Metronic Hooks**: اضافه شدن تمام hook‌های مترونیک
  - `useSliderInput` - همگام‌سازی Slider + Input عددی
  - `useViewport` - دریافت ابعاد پنجره
  - `useFileUpload` - مدیریت آپلود فایل با drag & drop
  - `useRecaptchaV2` - مدیریت Google reCAPTCHA v2
  - Hook‌های موجود: `useBodyClass`, `useCopyToClipboard`, `useIsMobile`, `useMenu`, `useMounted`, `useScrollPosition`

- **Custom Hooks**: hook‌های سفارشی برای نیازهای پروژه
  - `useDebounce` - تاخیر در اعمال تغییرات (برای جستجو)
  - `useNumberInput` - مدیریت input عددی با پشتیبانی اعداد فارسی و جداکننده هزارگان

- **Helper Functions**: توابع کمکی از مترونیک
  - `throttle`, `debounce` - کنترل فراخوانی توابع
  - `uid` - تولید شناسه یکتا
  - `getInitials` - استخراج حروف اول نام
  - `timeAgo` - نمایش زمان نسبی

### Fixed
- **RTL Issues**: رفع مشکلات RTL در تمام کامپوننت‌ها
  - رفع مشکل RTL در DropdownMenu، Select، Dialog، Sheet
  - رفع مشکل RTL در جداول (تغییر `text-left` به `text-start`)
  - رفع مشکل RTL در AlertDialog
  - رفع مشکل RTL در صفحه پرینت فیش حقوقی
  - افزودن CSS rules برای Radix popper content و menu/listbox

### Changed
- **Providers Structure**: تغییر ساختار providers
  - اضافه شدن `I18nProvider` به `app/providers.tsx`
  - ترتیب جدید: SessionProvider > I18nProvider > ThemeProvider > QueryClientProvider
- **Language Config**: تنظیمات زبان
  - تغییر زبان پیش‌فرض از انگلیسی به فارسی
  - حذف زبان‌های غیرضروری (Spanish, German, Chinese)
  - تنظیم `fallbackLng` به 'fa'

### Technical Details
- تمام کامپوننت‌های Radix UI حالا direction را از `RadixDirectionProvider` دریافت می‌کنند
- تشخیص خودکار زبان از localStorage و browser language
- تغییر خودکار `dir` attribute در document هنگام تغییر زبان
- TypeScript بدون خطا

### Files Changed
- `i18n/config.ts` - تنظیمات زبان
- `i18n/messages/fa.json` - ترجمه فارسی (جدید)
- `i18n/format.ts` - format utilities (جدید)
- `hooks/use-slider-input.ts` - slider input hook (جدید)
- `hooks/use-viewport.ts` - viewport hook (جدید)
- `hooks/use-file-upload.ts` - file upload hook (جدید)
- `hooks/use-recaptcha-v2.ts` - recaptcha hook (جدید)
- `hooks/use-debounce.ts` - debounce hook (جدید)
- `hooks/use-number-input.ts` - number input hook (جدید)
- `hooks/index.ts` - hooks barrel export (جدید)
- `hooks/README.md` - مستندات hooks (جدید)
- `lib/helpers.ts` - helper functions از مترونیک
- `providers/i18n-provider.tsx` - اضافه شدن فارسی و بهینه‌سازی
- `hooks/useTranslation.ts` - hook ترجمه (جدید)
- `app/providers.tsx` - فعال‌سازی I18nProvider
- `components/layouts/header/language-switcher.tsx` - switcher (جدید)
- `components/layouts/header/header.tsx` - اضافه شدن switcher
- `components/ui/table.tsx` - text-start
- `components/ui/alert-dialog.tsx` - text-start
- `app/dashboard/payroll-items/[id]/print/page.tsx` - text-start
- `app/globals.css` - CSS rules برای Radix RTL
- `README.md` - مستندات i18n و RTL

### Usage Examples

**استفاده از useDebounce برای جستجو:**
```tsx
const [search, setSearch] = useState('');
const debouncedSearch = useDebounce(search, 300);
```

**استفاده از useNumberInput برای فیلدهای عددی:**
```tsx
const { display, onChange } = useNumberInput(0);
<Input value={display} onChange={(e) => onChange(e.target.value)} />
```

**استفاده از getInitials برای Avatar:**
```tsx
import { getInitials } from '@/lib/helpers';
const initials = getInitials('علی محمدی'); // 'عم'
```

### Migration Notes
برای استفاده از سیستم ترجمه در کامپوننت‌های جدید:

```tsx
import { useTranslation, useTypedTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/providers/i18n-provider';

function MyComponent() {
  const { t } = useTranslation();
  const { tButton, tLabel, tMessage } = useTypedTranslation();
  const { language, changeLanguage } = useLanguage();

  return (
    <div>
      <h1>{t('common.messages.welcome')}</h1>
      <button>{tButton('save')}</button>
    </div>
  );
}
```

---

## [1.0.0] - 2025-01-XX

### Initial Release
- سیستم مدیریت فیش حقوقی
- مدیریت پیمان‌ها و پرسنل
- آپلود تکی و دسته‌ای فیش
- جستجو با کد ملی
- حقوق ماهانه
- پرینت فیش حقوقی
