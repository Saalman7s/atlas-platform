# Bulk Import Components

این پوشه شامل کامپوننت‌های ماژولار صفحه جزئیات ورود دسته‌ای پرسنل است.

## ساختار

```
_components/
├── types.ts                    # تایپ‌ها و تعاریف مشترک
├── import-info-card.tsx        # کارت اطلاعات ورود
├── sheet-selector.tsx          # انتخاب شیت Excel
├── header-row-selector.tsx     # انتخاب ردیف عناوین
├── column-mapping.tsx          # تطبیق ستون‌ها
├── import-options.tsx          # تنظیمات ورود و دکمه پردازش
├── import-results.tsx          # نمایش نتایج پردازش
└── index.ts                    # Export همه کامپوننت‌ها
```

## کامپوننت‌ها

### 1. ImportInfoCard
نمایش اطلاعات اولیه فایل آپلود شده (نام فایل، حجم، پیمان، وضعیت)

### 2. SheetSelector
انتخاب شیت از لیست شیت‌های موجود در فایل Excel

### 3. HeaderRowSelector
انتخاب ردیف عناوین ستون‌ها با نمایش محتوای 10 ردیف اول

### 4. ColumnMapping
تطبیق ستون‌های Excel با فیلدهای سیستم + تشخیص خودکار

### 5. ImportOptions
تنظیمات حالت ورود (CREATE/UPDATE/UPSERT) و دکمه شروع پردازش

### 6. ImportResults
نمایش خلاصه و جزئیات نتایج پردازش

## استفاده

```tsx
import {
  ImportInfoCard,
  SheetSelector,
  HeaderRowSelector,
  ColumnMapping,
  ImportOptions,
  ImportResults,
  type ImportDetail,
} from './_components'
```

## مزایای ماژولار کردن

1. **خوانایی بهتر**: هر کامپوننت مسئولیت مشخصی دارد
2. **نگهداری آسان‌تر**: تغییرات در یک کامپوننت بقیه را تحت تاثیر قرار نمی‌دهد
3. **قابلیت استفاده مجدد**: کامپوننت‌ها در جاهای دیگر قابل استفاده هستند
4. **تست پذیری**: هر کامپوننت به صورت مستقل قابل تست است
