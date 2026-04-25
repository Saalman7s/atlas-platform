# Payroll App - سامانه فیش حقوقی

## RTL & i18n Setup

این پروژه از سیستم i18n مترونیک استفاده می‌کند که شامل:

### کامپوننت‌های اصلی:
- `providers/i18n-provider.tsx` - Provider اصلی i18n با پشتیبانی RTL
- `i18n/config.ts` - تنظیمات زبان‌ها (فارسی، انگلیسی، عربی)
- `i18n/messages/` - فایل‌های ترجمه JSON
- `i18n/format.ts` - توابع فرمت‌دهی تاریخ و پول
- `hooks/useTranslation.ts` - Hook برای استفاده از ترجمه‌ها

### ویژگی‌ها:
1. **RadixDirectionProvider** - تمام کامپوننت‌های Radix UI (DropdownMenu, Select, Dialog و...) به‌طور خودکار RTL می‌شوند
2. **تشخیص خودکار زبان** - از localStorage و browser language استفاده می‌کند
3. **تغییر direction در document** - هنگام تغییر زبان، `dir` attribute به‌طور خودکار تغییر می‌کند
4. **Language Switcher** - در header برای تغییر زبان

### استفاده:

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
      <p>Current: {language.name}</p>
    </div>
  );
}
```

### CSS RTL:
- از `text-start` به جای `text-left` استفاده شده
- از `ps-*` و `pe-*` به جای `pl-*` و `pr-*` استفاده شده
- جداول، منوها و dropdown‌ها به‌طور خودکار RTL می‌شوند

### زبان پیش‌فرض:
فارسی (fa) - RTL

برای افزودن زبان جدید:
1. فایل JSON در `i18n/messages/` بسازید
2. زبان را به `i18n/config.ts` اضافه کنید
3. import را در `providers/i18n-provider.tsx` اضافه کنید
