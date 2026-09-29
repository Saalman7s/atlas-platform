# Eitaa SDK Integration

این دایرکتوری شامل component ها و utilities مربوط به یکپارچه‌سازی با Eitaa WebApp SDK است.

## ساختار

```
components/eitaa/
├── EitaaDemo.tsx          # Component نمونه برای تست SDK
└── README.md              # این فایل
```

## Hooks موجود

### Core Hooks

- **`useEitaa()`** — دسترسی به WebApp instance و وضعیت محیط
- **`useEitaaBackButton()`** — مدیریت دکمه بازگشت ایتا
- **`useEitaaTheme()`** — دسترسی به تم و رنگ‌های ایتا
- **`useEitaaHaptic()`** — Haptic feedback (لرزش)
- **`useEitaaViewport()`** — اطلاعات viewport و safe areas
- **`useEitaaClosingConfirmation()`** — مدیریت تاییدیه بستن برنامک

## استفاده

### مثال ساده

```tsx
import { useEitaa } from '@/providers/eitaa-provider';
import { useEitaaHaptic } from '@/hooks/useEitaaHaptic';

function MyComponent() {
  const { isEitaaEnvironment } = useEitaa();
  const { impactOccurred } = useEitaaHaptic();

  const handleClick = () => {
    impactOccurred('medium');
    // انجام عملیات
  };

  return (
    <button onClick={handleClick}>
      کلیک کنید
    </button>
  );
}
```

### استفاده از Back Button

```tsx
import { useEitaaBackButton } from '@/hooks/useEitaaBackButton';
import { useRouter } from 'next/navigation';

function MyPage() {
  const router = useRouter();
  
  useEitaaBackButton({
    enabled: true,
    onBack: () => router.push('/dashboard'),
  });

  return <div>محتوای صفحه</div>;
}
```

### استفاده از Theme

```tsx
import { useEitaaTheme } from '@/hooks/useEitaaTheme';

function ThemedComponent() {
  const { isDark, themeParams } = useEitaaTheme();

  return (
    <div style={{ 
      backgroundColor: themeParams.bgColor,
      color: themeParams.textColor 
    }}>
      {isDark ? 'حالت تاریک' : 'حالت روشن'}
    </div>
  );
}
```

### استفاده از Safe Areas

```tsx
import { useEitaaViewport } from '@/hooks/useEitaaViewport';

function SafeAreaComponent() {
  const { safeAreaInset } = useEitaaViewport();

  return (
    <div style={{ 
      paddingTop: safeAreaInset.top,
      paddingBottom: safeAreaInset.bottom 
    }}>
      محتوا در ناحیه امن
    </div>
  );
}
```

### Closing Confirmation

```tsx
import { useState } from 'react';
import { useEitaaClosingConfirmation } from '@/hooks/useEitaaClosingConfirmation';

function FormComponent() {
  const [hasChanges, setHasChanges] = useState(false);
  
  useEitaaClosingConfirmation(hasChanges);

  return (
    <form onChange={() => setHasChanges(true)}>
      {/* فیلدهای فرم */}
    </form>
  );
}
```

## CSS Classes

فایل `css/eitaa.css` شامل utility classes برای safe areas است:

```css
.eitaa-safe-area              /* تمام safe areas */
.eitaa-safe-area-top          /* فقط بالا */
.eitaa-safe-area-bottom       /* فقط پایین */
.eitaa-content-safe-area      /* content safe areas */
.eitaa-viewport-height        /* ارتفاع viewport */
```

## تست

برای تست integration، به صفحه `/eitaa-test` بروید.

## مستندات

- **SDK Reference:** `docs/integrations/eitaa/SDK_REFERENCE.md`
- **Integration Plan:** `docs/EITAA_INTEGRATION.md`
- **Official Docs:** https://developer.eitaa.com
