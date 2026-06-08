# رفع مشکل ناحیه قابل کلیک Sidebar Menu Items

## مشکل

در منوی sidebar، آیتم‌هایی که دارای `Link` هستند یک مشکل کلیدی دارند:
- وقتی روی دکمه منو می‌روید و فعال می‌شود، کلیک کردن روی لبه‌ها یا padding منو کار نمی‌کند
- باید دقیقاً روی متن وسط کلیک کنید تا لینک اجرا شود
- این مشکل تجربه کاربری بدی ایجاد می‌کند

## علت ریشه‌ای

در کامپوننت `AccordionMenuItem` (که معمولاً در `components/ui/accordion-menu.tsx` قرار دارد)، ساختار به این صورت است:

```tsx
<AccordionPrimitive.Trigger className="... px-2 py-1.5 ...">
  <Link href="..." className="w-full">
    محتوای لینک
  </Link>
</AccordionPrimitive.Trigger>
```

**مشکل اینجاست:**
- `padding` روی `Trigger` اعمال می‌شود (px-2 py-1.5)
- `Link` فقط `width: 100%` دارد ولی padding ندارد
- نتیجه: padding ناحیه قابل کلیک نیست، فقط محتوای داخلی `Link` کلیک می‌شود

## راه‌حل

padding را از `Trigger` بردارید و به `Link` اضافه کنید:

### قبل از اصلاح:
```tsx
const itemVariants = cva(
  'relative cursor-pointer ... px-2 py-1.5 ... [&>a]:w-full [&>a]:items-center [&>a]:gap-2',
  // ...
);
```

### بعد از اصلاح:
```tsx
const itemVariants = cva(
  'relative cursor-pointer ... [&>a]:w-full [&>a]:items-center [&>a]:gap-2 [&>a]:px-2 [&>a]:py-1.5',
  //                       ^^^^^ padding حذف شد                                        ^^^^^ padding به Link منتقل شد
  // ...
);
```

## پیاده‌سازی در Etebar

فایل: `apps/etebar/components/ui/accordion-menu.tsx`

خط 197 را تغییر دهید:

```diff
 const itemVariants = cva(
-  'relative cursor-pointer select-none flex w-full text-start items-center text-foreground rounded-lg gap-2 px-2 py-1.5 text-sm outline-hidden transition-colors hover:bg-accent hover:text-accent-foreground data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground disabled:opacity-50 disabled:bg-transparent focus-visible:bg-accent focus-visible:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:opacity-60 [&_svg:not([class*=size-])]:size-4 [&_svg]:shrink-0 [&_a]:flex [&>a]:w-full [&>a]:items-center [&>a]:gap-2',
+  'relative cursor-pointer select-none flex w-full text-start items-center text-foreground rounded-lg text-sm outline-hidden transition-colors hover:bg-accent hover:text-accent-foreground data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground disabled:opacity-50 disabled:bg-transparent focus-visible:bg-accent focus-visible:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:opacity-60 [&_svg:not([class*=size-])]:size-4 [&_svg]:shrink-0 [&_a]:flex [&>a]:w-full [&>a]:items-center [&>a]:gap-2 [&>a]:px-2 [&>a]:py-1.5',
   {
     variants: {
       variant: {
```

## بررسی در سایر App‌ها

اگر در app دیگری (مثل `ai-print` یا `payroll`) از `AccordionMenu` با `Link` داخل آیتم‌ها استفاده می‌کنید:

1. فایل `components/ui/accordion-menu.tsx` را چک کنید
2. دنبال `itemVariants = cva(...)` بگردید
3. اطمینان حاصل کنید که padding روی selector `[&>a]:px-* [&>a]:py-*` است، نه مستقیم روی کلاس اصلی

## تست

بعد از اعمال تغییر:

```bash
cd apps/<app-name>
npx tsc --noEmit  # باید بدون خطا پاس شود
```

سپس dev server را اجرا کنید و تست کنید:
- روی لبه‌های منو کلیک کنید
- روی padding آیتم‌ها کلیک کنید
- همه‌جای آیتم منو باید قابل کلیک باشد

## نکات مهم

- این مشکل **فقط** زمانی رخ می‌دهد که `children` در `AccordionMenuItem` یک `<Link>` باشد
- اگر `AccordionMenuSubTrigger` استفاده می‌کنید (برای منوهای dropdown)، معمولاً مشکلی ندارد چون `children` اش فقط متن و آیکون است
- این یک مشکل رایج در Metronic components است که padding روی wrapper قرار داده می‌شود، نه روی لینک داخلی

## مراجع

- Commit: `fix(etebar): make entire sidebar menu item clickable by moving padding to Link`
- تاریخ: 1405/03/18 (2026-06-08)
- فایل تغییریافته: `apps/etebar/components/ui/accordion-menu.tsx`

---

**خلاصه یک‌خطی:** padding را از Trigger بردارید و با `[&>a]:px-2 [&>a]:py-1.5` به Link منتقل کنید تا کل ناحیه قابل کلیک شود.
