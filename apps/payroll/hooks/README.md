# Hooks - پروژه Payroll

این پوشه شامل تمام custom hooks مورد استفاده در پروژه است که از مترونیک کپی شده یا برای نیازهای خاص پروژه نوشته شده‌اند.

## Hooks از Metronic

### useBodyClass
اضافه/حذف کلاس به `document.body` با cleanup خودکار.

```tsx
import { useBodyClass } from '@/hooks';

function Layout() {
  useBodyClass('demo1 sidebar-fixed header-fixed');
  return <div>...</div>;
}
```

### useCopyToClipboard
کپی متن به clipboard با feedback موقت.

```tsx
import { useCopyToClipboard } from '@/hooks';

const { isCopied, copyToClipboard } = useCopyToClipboard({ timeout: 2000 });

<Button onClick={() => copyToClipboard(text)}>
  {isCopied ? 'کپی شد' : 'کپی'}
</Button>
```

### useFileUpload
مدیریت آپلود فایل با drag & drop.

```tsx
import { useFileUpload } from '@/hooks';

const [state, actions] = useFileUpload({
  maxFiles: 5,
  maxSize: 5 * 1024 * 1024, // 5MB
  accept: 'image/*',
  multiple: true,
});

<div
  onDragEnter={actions.handleDragEnter}
  onDragLeave={actions.handleDragLeave}
  onDragOver={actions.handleDragOver}
  onDrop={actions.handleDrop}
>
  <input {...actions.getInputProps()} />
</div>
```

### useIsMobile
تشخیص موبایل بر اساس breakpoint 992px (lg).

```tsx
import { useIsMobile } from '@/hooks';

const isMobile = useIsMobile();
```

### useMenu
مدیریت وضعیت منو (active/expanded).

```tsx
import { useMenu } from '@/hooks';

const { isActive, hasActiveChild } = useMenu(pathname);
```

### useMounted
جلوگیری از hydration mismatch در SSR.

```tsx
import { useMounted } from '@/hooks';

const mounted = useMounted();
if (!mounted) return null;
// حالا window, localStorage امن هستند
```

### useRecaptchaV2
مدیریت Google reCAPTCHA v2.

```tsx
import { useRecaptchaV2 } from '@/hooks';

const { containerRef, getResponse, reset } = useRecaptchaV2(siteKey);
```

### useScrollPosition
دریافت scroll position صفحه یا element.

```tsx
import { useScrollPosition } from '@/hooks';

const scrollY = useScrollPosition();
const isSticky = scrollY > 200;
```

### useSliderInput
همگام‌سازی Slider + Input عددی.

```tsx
import { useSliderInput } from '@/hooks';

const { sliderValues, inputValues, handleSliderChange, handleInputChange } =
  useSliderInput({ minValue: 0, maxValue: 10000, initialValue: [0, 10000] });
```

### useViewport
دریافت ابعاد پنجره در real-time.

```tsx
import { useViewport } from '@/hooks';

const [height, width] = useViewport();
```

## Custom Hooks

### useDebounce
تاخیر در اعمال تغییرات (برای جستجو).

```tsx
import { useDebounce } from '@/hooks';

const [search, setSearch] = useState('');
const debouncedSearch = useDebounce(search, 300);

useEffect(() => {
  // fetch با debouncedSearch
}, [debouncedSearch]);
```

### useNumberInput
مدیریت input عددی با پشتیبانی اعداد فارسی و جداکننده هزارگان.

```tsx
import { useNumberInput } from '@/hooks';

const { display, value, onChange, reset, setValue } = useNumberInput(0);

<Input
  value={display}              // نمایش: "۱,۲۳۴,۰۰۰"
  onChange={(e) => {
    const num = onChange(e.target.value);  // برمی‌گرداند: 1234000
    form.setValue('amount', num);
  }}
  inputMode="numeric"
  dir="ltr"
/>
```

### useCurrentUser
دریافت اطلاعات کاربر جاری از session.

```tsx
import { useCurrentUser } from '@/hooks';

const user = useCurrentUser();
```

### useSidebar
مدیریت وضعیت sidebar (باز/بسته).

```tsx
import { useSidebar } from '@/hooks';

const { isOpen, toggle, open, close } = useSidebar();
```

### useTranslation
استفاده از سیستم i18n.

```tsx
import { useTranslation, useTypedTranslation } from '@/hooks';

const { t } = useTranslation();
const { tButton, tLabel, tMessage } = useTypedTranslation();

<h1>{t('common.messages.welcome')}</h1>
<button>{tButton('save')}</button>
```

## Import

می‌توانید از index file برای import استفاده کنید:

```tsx
import { useIsMobile, useCopyToClipboard, useDebounce } from '@/hooks';
```

یا مستقیم از فایل:

```tsx
import { useIsMobile } from '@/hooks/use-mobile';
```
