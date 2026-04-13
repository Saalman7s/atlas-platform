# TABLE_STYLING_FIX.md — رفع مشکل استایل جدول و RTL
> تاریخ: 1405/04 | وضعیت: **نیمه‌کاره — session جدید ادامه دهید**

---

## 🔴 مشکل اصلی: استایل جداول در همه صفحات خراب است

### ریشه مشکل (کشف‌شده)
جداول در صفحاتی مثل `dashboard/credits`, `dashboard/introductions` و غیره استایل درستی ندارند.
بررسی کامل نشان داد:

1. **کامپوننت‌های DataGrid عین مترونیک هستند** — diff نشان داد تفاوتی ندارند:
   - `data-grid.tsx` ✅ عین مترونیک
   - `data-grid-table.tsx` ✅ عین مترونیک (فقط یک label فارسی)
   - `data-grid-column-header.tsx` ✅ عین مترونیک
   - `data-grid-pagination.tsx` ✅ عین مترونیک
   - `card.tsx` ✅ عین مترونیک

2. **مشکل CSS vars** — `success`, `warning`, `info`, `mono` color variables تعریف نشده‌اند:
   - `globals.css` هیچ `--color-success`, `--color-warning`, `--color-info` ندارد
   - Badge با `appearance="light"` fallback به `var(--color-green-500)` می‌کند ولی اگر Tailwind v4 color vars نداشته باشد، نمایش خراب می‌شود

3. **مشکل `.card` utility class** — در `credits-stats.tsx` از `className="card p-5"` استفاده شده
   ولی `.card` یک **CSS utility class نیست** در metronic react — بلکه باید از `<Card>` component استفاده کرد.
   - `.kt-card` در HTML version هست ولی در React version فقط `<Card>` component داریم.

4. **`@source` در globals.css** — این خط هست:
   ```css
   @source "../../../vendor/metronic/metronic-tailwind-react-demos/components";
   ```
   ولی آیا Tailwind v4 با این path درست کار می‌کند؟ **باید verify شود.**

5. **`tailwind.config.ts` بی‌تأثیر** — چون Tailwind v4 است و config از CSS کنترل می‌شود.

---

## ✅ کارهای انجام‌شده در این session

### dashboard/credits — بازنویسی کامل
- `_components/credits-table.tsx` — کپی دقیق از `user-list.tsx` مترونیک با:
  - ستون‌های کامل: پرسنل (avatar+نام+کد)، واحد، سقف ماهانه، بدهی جاری، اقساط باقی‌مانده، وضعیت، تاریخ ثبت
  - `KeenIcon` به جای lucide-react در همه جا
  - `AlertDialog` مترونیک برای حذف (نه custom overlay)
  - `CreditActions` component جدا (hook درست)
  - RTL: `start`/`end`/`ps`/`pe`/`me`/`ms`
  - تاریخ: `toJalali()`
  - فیلتر وضعیت با `<Select>` داخل `CardHeader`

- `_components/credits-stats.tsx` — بازنویسی با `<Card>` component (نه `.card` utility)
  ⚠️ **نکته**: باید از `<Card className="p-5">` استفاده شود نه `className="card p-5"`

- `_components/credits-filters.tsx` — **حذف شد** (تکراری با toolbar داخل جدول)

- `page.tsx` — بازنویسی بدون CreditsFilters تکراری

- `loading.tsx` — همسو با الگوی جدید

- `app/api/credits/stats/route.ts` — غنی‌تر شد:
  - قبلاً: `{total, pending, review, approved, rejected}`
  - الان: `{total, pending, approved, rejected, totalAmount, approvedMonthlyLimit, approvedCurrentDebt}`

---

## 🔧 کارهای باقی‌مانده برای session بعدی

### 1. رفع مشکل `.card` utility class در credits-stats.tsx
```tsx
// ❌ اشتباه فعلی:
<div className="card p-5 flex items-start gap-4">

// ✅ درست:
<Card className="p-5 flex items-start gap-4">
  ...
</Card>
```
فایل: `apps/etebar/app/dashboard/credits/_components/credits-stats.tsx`

### 2. اضافه کردن CSS variables به globals.css
این متغیرها باید به `apps/etebar/app/globals.css` اضافه شوند:
```css
@layer base {
  :root {
    /* Success */
    --color-success: var(--color-green-600);
    --color-success-foreground: var(--color-white);
    --color-success-accent: var(--color-green-600);
    --color-success-soft: var(--color-green-100);

    /* Warning */
    --color-warning: var(--color-yellow-500);
    --color-warning-foreground: var(--color-white);
    --color-warning-accent: var(--color-yellow-600);
    --color-warning-soft: var(--color-yellow-100);

    /* Info */
    --color-info: var(--color-violet-500);
    --color-info-foreground: var(--color-white);
    --color-info-accent: var(--color-violet-600);
    --color-info-soft: var(--color-violet-100);

    /* Mono */
    --mono: var(--color-zinc-900);
    --mono-foreground: var(--color-white);
  }

  .dark {
    --color-success-soft: var(--color-green-950);
    --color-warning-soft: var(--color-yellow-950);
    --color-info-soft: var(--color-violet-950);
    --mono: var(--color-zinc-100);
    --mono-foreground: var(--color-zinc-900);
  }
}
```

### 3. بررسی و fix سایر صفحات با همین الگو
صفحاتی که جدول دارند و باید بررسی شوند:
- `dashboard/introductions` — `introductions-table.tsx`
- `dashboard/suppliers` — `suppliers-table.tsx`
- `dashboard/installments` — جدول
- `dashboard/contracts` — جدول
- `dashboard/users` — جدول

برای هر کدام:
1. حذف `lucide-react` imports — جایگزین `KeenIcon`
2. حذف custom delete dialog — جایگزین `AlertDialog`
3. اطمینان از `appearance="light"` در Badge
4. اطمینان از RTL classes: `ps-`/`pe-`/`ms-`/`me-`/`start-`/`end-`
5. تاریخ‌ها با `toJalali()`

### 4. بررسی @source در globals.css
```bash
# اجرا کنید و ببینید آیا کلاس‌ها درست build می‌شوند:
cd apps/etebar && pnpm build 2>&1 | grep -i "error\|warn" | head -20
```

---

## 📁 ساختار فایل‌های credits (وضعیت فعلی)
```
app/dashboard/credits/
├── page.tsx                    ✅ بازنویسی‌شده
├── loading.tsx                 ✅ بازنویسی‌شده
├── _components/
│   ├── credits-table.tsx       ✅ بازنویسی کامل از مترونیک
│   ├── credits-stats.tsx       ⚠️ نیاز به fix: .card → <Card>
│   ├── credit-status-badge.tsx ✅ سالم
│   ├── credit-detail.tsx       — دست‌نخورده
│   ├── credit-form.tsx         — دست‌نخورده
│   ├── installment-preview.tsx — دست‌نخورده
│   └── personnel-selector.tsx  — دست‌نخورده
└── [id]/page.tsx               — دست‌نخورده

app/api/credits/
├── route.ts                    ✅ سالم
└── stats/route.ts              ✅ بازنویسی‌شده (فیلدهای بیشتر)
```

---

## 🎯 اولویت‌بندی برای session بعدی

**اولویت ۱ — fix فوری (5 دقیقه):**
- اضافه کردن CSS vars (`success`, `warning`, `info`, `mono`) به `globals.css`
- تغییر `className="card p-5"` به `<Card className="p-5">` در `credits-stats.tsx`

**اولویت ۲ — بررسی صفحات دیگر (هر صفحه 10-15 دقیقه):**
- `introductions-table.tsx`
- `suppliers-table.tsx`
- `installments` page

**اولویت ۳ — تأیید build:**
- `cd apps/etebar && npx tsc --noEmit`
- `pnpm lint`

---

## 🔑 نکات کلیدی برای agent بعدی

1. **Tailwind v4** — `tailwind.config.ts` بی‌تأثیر است. همه چیز از `globals.css` کنترل می‌شود.
2. **`.card` CSS class وجود ندارد** — از `<Card>` component استفاده کن.
3. **Badge colors** از CSS variables با fallback کار می‌کنند — اگر var تعریف نشده باشد، fallback به tailwind color است که در v4 باید از `--color-green-500` syntax استفاده کرد.
4. **RTL** — همیشه `ps-`/`pe-` به جای `pl-`/`pr-`، `ms-`/`me-` به جای `ml-`/`mr-`، `start-`/`end-` به جای `left-`/`right-`
5. **KeenIcon** — import از `@/components/ui/keenicons`، نه از `@/components/keenicons`
6. **تاریخ** — همیشه `toJalali()` از `@atlas/persian-date`
7. **AlertDialog** — برای همه دیالوگ‌های حذف، نه custom div overlay
