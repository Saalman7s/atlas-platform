# i18n Setup for Etebar App

> **Status**: ✅ Core infrastructure implemented, ready to use
> **Languages**: Persian (fa) - RTL, English (en) - LTR

---

## Overview

The i18n system is based on Metronic's implementation using `react-i18next` with full RTL support via `@radix-ui/react-direction`.

### Key Features:
- **Automatic RTL/LTR switching** based on language
- **RadixDirectionProvider** ensures all Radix UI components (Dialog, DropdownMenu, Select, etc.) respect direction
- **Persistent language selection** via localStorage
- **Type-safe translation helpers** for common patterns
- **No page reload** required when switching languages

---

## File Structure

```
apps/etebar/
├── i18n/
│   ├── config.ts                    # Language definitions
│   ├── messages/
│   │   ├── fa.json                  # Persian translations
│   │   └── en.json                  # English translations
│   └── format.ts                    # (Optional) Date/number formatters
├── providers/
│   └── i18n-provider.tsx            # Main i18n provider with RTL support
├── hooks/
│   └── useTranslation.ts            # Translation hooks
└── components/layouts/header/
    └── language-switcher.tsx        # Language switcher component (ready to use)
```

---

## Implementation Details

### 1. Config (`i18n/config.ts`)
```typescript
export interface Language {
  code: string;
  name: string;
  shortName: string;
  direction: 'ltr' | 'rtl';
  flag: string;
}

export const I18N_LANGUAGES: Language[] = [
  { code: 'fa', name: 'فارسی', shortName: 'FA', direction: 'rtl', flag: '/media/flags/iran.svg' },
  { code: 'en', name: 'English', shortName: 'EN', direction: 'ltr', flag: '/media/flags/united-states.svg' },
];

export const DEFAULT_LANGUAGE = 'fa';
```

### 2. Provider (`providers/i18n-provider.tsx`)
- Initializes i18next with language detector
- Wraps app with `RadixDirectionProvider` for automatic RTL
- Updates `document.documentElement.dir` on language change
- Exports `useLanguage()` hook for language switching

### 3. Translation Files (`i18n/messages/*.json`)

**Structure:**
```json
{
  "common": {
    "buttons": { "save": "ذخیره", "cancel": "انصراف", ... },
    "labels": { "name": "نام", "email": "ایمیل", ... },
    "messages": { "welcome": "خوش آمدید", "loading": "در حال بارگذاری...", ... },
    "status": { "active": "فعال", "pending": "در انتظار", ... }
  },
  "navigation": {
    "dashboard": "داشبورد",
    "personnel": "پرسنل",
    ...
  },
  "pages": {
    "personnel": {
      "title": "مدیریت پرسنل",
      "add": "افزودن پرسنل",
      ...
    }
  }
}
```

### 4. Hooks (`hooks/useTranslation.ts`)

**Basic usage:**
```typescript
import { useTranslation } from '@/hooks/useTranslation';

const { t } = useTranslation();
t('common.buttons.save'); // "ذخیره"
```

**Typed helpers:**
```typescript
import { useTypedTranslation } from '@/hooks/useTranslation';

const { tButton, tLabel, tMessage, tNav, tStatus } = useTypedTranslation();

tButton('save');        // "ذخیره"
tLabel('name');         // "نام"
tMessage('loading');    // "در حال بارگذاری..."
tNav('dashboard');      // "داشبورد"
tStatus('active');      // "فعال"
```

---

## Usage Examples

### In Components

```tsx
'use client';

import { useTranslation, useTypedTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/providers/i18n-provider';
import { Button } from '@/components/ui/button';

export function MyComponent() {
  const { t } = useTranslation();
  const { tButton, tLabel } = useTypedTranslation();
  const { language, changeLanguage } = useLanguage();

  return (
    <div>
      <h1>{t('pages.personnel.title')}</h1>
      <p>{t('common.messages.welcome')}</p>
      
      <Button onClick={() => changeLanguage('en')}>
        {tButton('save')}
      </Button>
      
      <p>Current: {language.name} ({language.direction})</p>
    </div>
  );
}
```

### In Server Components

**Note**: i18n is client-side only. For server components, use static text or pass translations as props from a client wrapper.

```tsx
// ❌ BAD: Server component
export default function ServerPage() {
  const { t } = useTranslation(); // Error: hooks only work in client components
}

// ✅ GOOD: Client wrapper
'use client';
export function ClientWrapper({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  return <div>{t('common.messages.welcome')}{children}</div>;
}
```

---

## Adding Language Switcher to Header

The `LanguageSwitcher` component is already created at:
`apps/etebar/components/layouts/header/language-switcher.tsx`

**To enable it:**

1. Open `apps/etebar/components/layouts/header/header.tsx`
2. Import the component:
   ```tsx
   import { LanguageSwitcher } from './language-switcher';
   ```
3. Add it to the header actions (usually near user menu):
   ```tsx
   <div className="flex items-center gap-2">
     <LanguageSwitcher />
     <HeaderUserMenu />
   </div>
   ```

**Component features:**
- Dropdown menu with flag icons
- Shows current language with checkmark
- Persists selection to localStorage
- Automatically updates document direction

---

## RTL Considerations

### CSS Classes (Already Applied in Etebar)
- ✅ Use `text-start` instead of `text-left`
- ✅ Use `text-end` instead of `text-right`
- ✅ Use `ps-*` (padding-start) instead of `pl-*`
- ✅ Use `pe-*` (padding-end) instead of `pr-*`
- ✅ Use `ms-*` (margin-start) instead of `ml-*`
- ✅ Use `me-*` (margin-end) instead of `mr-*`

### Radix UI Components
All Radix components (Dialog, DropdownMenu, Select, Popover, etc.) automatically respect the `dir` attribute set by `RadixDirectionProvider`. No manual configuration needed.

### Tables
Tables automatically flip in RTL mode. If you need to force LTR for specific content (like numbers or codes), use:
```tsx
<TableCell dir="ltr">12345</TableCell>
```

---

## Adding New Translations

### 1. Add to JSON files
Edit both `fa.json` and `en.json`:

```json
// fa.json
{
  "pages": {
    "new_feature": {
      "title": "عنوان جدید",
      "description": "توضیحات"
    }
  }
}

// en.json
{
  "pages": {
    "new_feature": {
      "title": "New Title",
      "description": "Description"
    }
  }
}
```

### 2. Use in component
```tsx
const { t } = useTranslation();
<h1>{t('pages.new_feature.title')}</h1>
```

### 3. (Optional) Add typed helper
Edit `hooks/useTranslation.ts`:
```typescript
export const useTypedTranslation = () => {
  const { t, i18n } = useI18nextTranslation();

  return {
    t,
    i18n,
    tButton: (key: string) => t(`common.buttons.${key}`),
    tLabel: (key: string) => t(`common.labels.${key}`),
    tMessage: (key: string) => t(`common.messages.${key}`),
    tNav: (key: string) => t(`navigation.${key}`),
    tStatus: (key: string) => t(`common.status.${key}`),
    tPage: (page: string, key: string) => t(`pages.${page}.${key}`), // New helper
  };
};
```

---

## Testing

### 1. Check language detection
- Open app in browser
- Open DevTools → Application → Local Storage
- Check `language` key (should be 'fa' by default)

### 2. Test RTL switching
```tsx
// Add temporary button to any page
import { useLanguage } from '@/providers/i18n-provider';

const { changeLanguage } = useLanguage();

<button onClick={() => changeLanguage('en')}>Switch to English</button>
<button onClick={() => changeLanguage('fa')}>Switch to Persian</button>
```

- Click buttons
- Observe:
  - Text direction changes
  - Dropdown menus flip
  - Padding/margins flip
  - `document.documentElement.dir` updates

### 3. Test translations
```tsx
const { t } = useTranslation();
console.log(t('common.buttons.save')); // Should log "ذخیره" in fa, "Save" in en
```

---

## Troubleshooting

### Issue: "useTranslation is not a function"
**Cause**: Trying to use hook in server component  
**Fix**: Add `'use client'` directive at top of file

### Issue: Direction not changing
**Cause**: Missing `RadixDirectionProvider` or `dir` attribute  
**Fix**: Ensure `I18nProvider` is wrapping your app in `providers.tsx`

### Issue: Translations not loading
**Cause**: JSON import error or i18n not initialized  
**Fix**: Check browser console for errors, verify JSON syntax

### Issue: Radix components not flipping in RTL
**Cause**: `RadixDirectionProvider` not wrapping the component  
**Fix**: Ensure `I18nProvider` is at the root level in `providers.tsx`

---

## Migration Guide (Converting Hardcoded Text)

### Before:
```tsx
<Button>ذخیره</Button>
<h1>مدیریت پرسنل</h1>
<Badge>فعال</Badge>
```

### After:
```tsx
import { useTypedTranslation } from '@/hooks/useTranslation';

const { tButton, tStatus } = useTypedTranslation();
const { t } = useTranslation();

<Button>{tButton('save')}</Button>
<h1>{t('pages.personnel.title')}</h1>
<Badge>{tStatus('active')}</Badge>
```

### Batch conversion script (optional):
```bash
# Find all hardcoded Persian text
grep -r "ذخیره\|ویرایش\|حذف" apps/etebar/app/dashboard/ --include="*.tsx"

# Replace manually or use sed (be careful!)
```

---

## Performance Considerations

- **Bundle size**: ~50KB for i18next + react-i18next (gzipped: ~15KB)
- **Initial load**: Translations loaded synchronously (no flash of untranslated content)
- **Language switching**: Instant (no page reload)
- **Memory**: Minimal (only active language loaded)

---

## Future Enhancements

### 1. Add Arabic support
```typescript
// i18n/config.ts
{ code: 'ar', name: 'العربية', shortName: 'AR', direction: 'rtl', flag: '/media/flags/saudi-arabia.svg' }

// i18n/messages/ar.json
{ "common": { "buttons": { "save": "حفظ", ... } } }
```

### 2. Add date/number formatting
```typescript
// i18n/format.ts
import { useLanguage } from '@/providers/i18n-provider';

export function useFormatters() {
  const { languageCode } = useLanguage();
  
  const formatNumber = (num: number) => {
    return new Intl.NumberFormat(languageCode === 'fa' ? 'fa-IR' : 'en-US').format(num);
  };
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(languageCode === 'fa' ? 'fa-IR' : 'en-US', {
      style: 'currency',
      currency: languageCode === 'fa' ? 'IRR' : 'USD',
    }).format(amount);
  };
  
  return { formatNumber, formatCurrency };
}
```

### 3. Add translation management
- Use [i18next-scanner](https://github.com/i18next/i18next-scanner) to extract keys
- Use [Locize](https://locize.com/) or [Crowdin](https://crowdin.com/) for collaborative translation

---

## Dependencies

```json
{
  "i18next": "^23.x",
  "react-i18next": "^14.x",
  "i18next-browser-languagedetector": "^7.x",
  "@radix-ui/react-direction": "^1.x"
}
```

Already installed in `apps/etebar/package.json`.

---

## Summary

✅ **Implemented:**
- i18n provider with RTL support
- Persian & English translations
- Type-safe translation hooks
- Language switcher component (ready to use)
- Automatic direction switching

🔄 **To Enable:**
- Add `<LanguageSwitcher />` to header (optional)
- Start using `useTranslation()` in components
- Gradually migrate hardcoded text to translation keys

📚 **References:**
- [react-i18next docs](https://react.i18next.com/)
- [Radix Direction docs](https://www.radix-ui.com/primitives/docs/utilities/direction-provider)
- Metronic implementation: `apps/payroll/` (reference)
