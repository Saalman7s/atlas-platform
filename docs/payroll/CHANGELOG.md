# Changelog - Payroll App

## [Unreleased] - 2025-01-XX

### Added
- **i18n System**: پیاده‌سازی کامل سیستم چندزبانه مترونیک
  - افزودن `I18nProvider` با پشتیبانی کامل RTL
  - افزودن `RadixDirectionProvider` برای کامپوننت‌های Radix UI
  - افزودن فایل ترجمه فارسی (`i18n/messages/fa.json`)
  - افزودن `useTranslation` و `useTypedTranslation` hooks
  - افزودن `formatDate`, `formatDateTime`, `formatTime`, `formatMoney` utilities
  - افزودن کامپوننت `LanguageSwitcher` در header
  - پشتیبانی از سه زبان: فارسی (پیش‌فرض)، انگلیسی، عربی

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
