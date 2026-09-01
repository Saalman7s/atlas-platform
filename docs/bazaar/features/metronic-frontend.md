# فاز ۱۶ — پیاده‌سازی کامل فرانت بازار طبق Metronic

> **قوانین پایه: [`docs/core/AGENT_TEMPLATE.md`](../../core/AGENT_TEMPLATE.md) — اول آن را کامل بخوان.**
> این سند فقط چیزهای مخصوص بازار را می‌گوید؛ قوانین عمومی تکرار نمی‌شوند.
>
> وضعیت فعلی: فرانت بازار **از Metronic نیامده**. `app/(protected)/layout.tsx` یک هدر
> دست‌ساز است (nav افقی + منوی «بیشتر»)، بدون sidebar، بدون breadcrumb، بدون
> toolbar استاندارد. صفحه‌ها کار می‌کنند ولی ساختارشان Metronic نیست.

---

## ۱. هدف

هر ۲۱ صفحهٔ `apps/bazaar/app/(protected)/` با **کپی از Metronic** بازسازی شود، روی
layout‑14، بدون حذف هیچ المانی (قانون ۲ در AGENT_TEMPLATE).

**این یک بازنویسی از صفر نیست.** منطق تجاری، API، hookها و تست‌های موجود
دست‌نخورده می‌مانند؛ فقط لایهٔ ظاهری از Metronic کپی و منطق موجود به آن وصل می‌شود.

---

## ۲. Layout — مدل ۱۴

مرجع: `vendor/metronic/metronic-tailwind-react-starter-kit/`

| چه چیزی | از کجا |
|---|---|
| ورودی layout | `app/(layouts)/layout-14/layout.tsx` |
| بدنه | `components/layouts/layout-14/index.tsx` |
| ۱۸ کامپوننت | `components/layouts/layout-14/components/*` |

**همه را کپی کن** به `apps/bazaar/components/layouts/layout-14/`، بعد:

1. `sidebar-primary-menu.tsx` و `toolbar-menu.tsx` را به `apps/bazaar/config/menu.ts`
   وصل کن (منبع منو همان می‌ماند؛ `roles` و `feature` فیلترها حفظ شوند).
2. `header-toolbar.tsx` → منوی کاربر واقعی: نام از `useSession()`، خروج با
   `signOut({ callbackUrl: '/login' })`. آیتم‌های نمایشی Metronic که معادل ندارند
   **حذف نشوند** — با `{/* TODO */}` کامنت شوند.
3. `header-logo.tsx` → `storeTitle(settings)` از `useStoreSettings()`.
4. `ScreenLoader` هم از starter-kit کپی شود (`components/screen-loader.tsx`).
5. `LayoutProvider` متغیرهای CSS را ست می‌کند؛ دست نخورند.

> `<html dir="rtl">` فقط در `app/layout.tsx` است و همان‌جا می‌ماند (قانون ۱۲).

---

## ۳. 🔴 باگ منوی کاربر — قبل از هر کار دیگر

**علامت:** در زوم ۲۲۰٪ یا دسکتاپ کم‌ارتفاع، منوی کاربر در هدر بریده می‌شود و
انگار «پشت» بقیهٔ المان‌ها می‌رود.

**علت واقعی (بررسی و تأیید شد — z-index نیست):**
`DropdownMenuContent` در `packages/core/ui/components/ui/dropdown-menu.tsx` داخل
Portal با `z-50` است، پس روی هدرِ `z-10` می‌نشیند. مشکل این است:

```
overflow-hidden          ← بدون هیچ max-height
```

Radix متغیر `--radix-dropdown-menu-content-available-height` را می‌دهد ولی استفاده
نشده. در ارتفاع کم، منو بلندتر از فضای موجود می‌شود، `overflow-hidden` می‌بُردش و
اسکرول هم ندارد → آیتم‌های پایینی غیرقابل‌دسترس.

**⚠️ این باگ خودِ Metronic است، نه drift محلی** — فایل `@atlas/ui` بایت‌به‌بایت با
`vendor/metronic/*/components/ui/dropdown-menu.tsx` یکی است (چک شد). پس طبق قانون
۱۱ این یک **انحراف عمدی** از upstream است و باید با کامنت دلیل ثبت شود.

**اصلاح** در `packages/core/ui/components/ui/dropdown-menu.tsx`، روی
`DropdownMenuContent` (و همان‌طور `DropdownMenuSubContent`):

```tsx
// انحراف عمدی از Metronic upstream (۱۴۰۵/۰۶/۱۱): upstream فقط overflow-hidden
// دارد و max-height ندارد، پس در زوم بالا یا نمایشگر کم‌ارتفاع منو بریده می‌شود.
'max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto'
// به‌جای: 'overflow-hidden'
```

و روی `DropdownMenuPrimitive.Content` اضافه کن: `collisionPadding={8}`.

**تأیید:** با Playwright در viewport کوتاه (مثلاً `{ width: 1366, height: 400 }` که
معادل زوم ۲۲۰٪ است) منوی کاربر باز شود و آخرین آیتمش قابل کلیک باشد.

چون فایل مشترک است، بعدش `apps/etebar` و `apps/kalapix` هم typecheck شوند.

---

## ۴. نگاشت صفحه → مرجع Metronic

مسیرهای پایه:
- `C` = `vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory`
- `D` = `vendor/metronic/metronic-tailwind-react-demos/app/(protected)`

| صفحهٔ بازار | مرجع |
|---|---|
| `pos` | `D/store-client/cart` + `D/store-client/checkout` (سبد + جمع فاکتور) |
| `products` | `C/product-list` |
| `products/hypermarket-quick-add` | `C/create-product` |
| فرم محصول (Sheet) | `C/components/product-form-sheet.tsx` |
| `inventory` | `C/current-stock` |
| `inventory/[productId]` | `C/per-product-stock` + `C/components/per-product-stock-sheet.tsx` |
| `invoices` | `C/order-list` |
| `invoices/[id]/receipt` | `D/store-client/order-receipt` |
| `categories` | `C/category-list` + `C/components/category-form-sheet.tsx` |
| `brands` | `C/category-list` (همان الگو) |
| `sponsors` | `C/customer-list` + `C/components/customer-form-sheet.tsx` |
| `settlement`, `settlement/suppliers` | `C/order-list-products` |
| `returns` | `C/order-details` + `C/components/order-details-sheet.tsx` |
| `reports` | `D/store-admin/dashboard` (کارت‌های KPI + نمودار) |
| `shifts` | `D/store-admin/dashboard/components/sales-activity.tsx` |
| `import` | `D/account/members/import-members` |
| `barcode-assign` | `C/all-stock` |
| `barcode-assign/print` | چاپی — فقط Container/Toolbar استاندارد شود |
| `users` | `D/user-management/users` |
| `profile` | `D/account/home/user-profile` |
| `settings` | `D/account/home/settings-*` + `C/components/settings-sheet.tsx` |

---

## ۵. ترتیب اجرا

هر مرحله = یک کامیت مستقل با typecheck پاک.

```
۱. باگ dropdown در packages/core/ui  ← اول، چون همه‌جا اثر دارد
۲. layout-14 کامل + منو + منوی کاربر
۳. products / categories / brands / inventory / barcode-assign
۴. pos / invoices / returns / shifts
۵. reports / settlement / sponsors / import
۶. users / profile / settings
```

**بعد از هر مرحله:**
```bash
cd apps/bazaar && npx tsc --noEmit && npx vitest run && npx eslint .
```

---

## ۶. ⛔ خط قرمزها — دست نزن

این‌ها منطق تجاری‌اند و تست زندهٔ میدانی دارند. فقط **ظاهرشان** عوض شود:

| فایل/مسیر | چرا |
|---|---|
| `app/api/**` | هیچ route ای عوض نشود |
| `lib/pricing/`, `lib/shift/`, `lib/payment/` | ریاضی پول و شیفت |
| `lib/pdf-invoice/` | جدول رمزگشایی GID — با زحمت زیاد به دست آمده |
| `app/(protected)/pos/hooks/use-cart.ts` | ترتیب سبد (تازه‌ترین بالا) عمدی است |
| `config/menu.ts` | ساختار `roles`/`feature`/`group` حفظ شود |
| `data-testid` های موجود | تست‌های Playwright به آن‌ها وابسته‌اند |

**`data-testid`های حیاتی:** `pos-barcode-input` · `pos-payable` ·
`pos-stale-shift` · `stale-shift-notice` · `settings-new-exhibition`

---

## ۷. نکته‌های مخصوص بازار

- **صفحهٔ فروش سر صندوق است.** فوکوس فیلد بارکد بعد از هر اسکن نباید بپرد؛ منطق
  `refocusKey` در `pos/page.tsx` حفظ شود.
- **ماژول‌های اختیاری:** `featureSponsor` و `featureExhibition` از
  `useStoreSettings()` — صفحه‌ها و آیتم‌های منوی مربوطه باید همچنان مخفی شوند.
- **نقش‌ها:** `OPERATOR` حالا افزودن/ویرایش محصول و import دارد
  ([`users-and-permissions.md`](./users-and-permissions.md)) — گیت UI با آن بخواند.
- **فیش چاپی** (`invoices/[id]/receipt`) عرض ۸ سانتی حرارتی دارد؛ layout‑14 نباید
  رویش اعمال شود.

---

## ۸. تعریف «تمام شد»

- [ ] باگ dropdown رفع و با viewport کوتاه تأیید شد
- [ ] هر ۲۱ صفحه روی layout‑14، هر فایل کپی‌شده با `// Source: vendor/metronic/...`
- [ ] هیچ المان Metronic حذف نشده (بلااستفاده‌ها `{/* TODO */}`)
- [ ] import فقط از `@atlas/ui`؛ هیچ `components/ui/*` محلی ساخته نشده
- [ ] `tsc --noEmit` + `vitest run` + `eslint` پاک در bazaar، etebar، kalapix
- [ ] چرخهٔ فروش زنده تست شد: اسکن → سبد → ثبت فاکتور → فیش
