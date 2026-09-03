# فاز ۱۶ — پیاده‌سازی کامل فرانت بازار طبق Metronic

> **قوانین پایه: [`docs/core/AGENT_TEMPLATE.md`](../../core/AGENT_TEMPLATE.md) — اول آن را کامل بخوان.**
> این سند فقط چیزهای مخصوص بازار را می‌گوید؛ قوانین عمومی تکرار نمی‌شوند.
>
> وضعیت فعلی در بخش ۰ پایین است — **اول آن را بخوان**، سند از آن‌جا ادامه پیدا می‌کند.

---

## ۰. وضعیت — کجا هستیم (به‌روزرسانی ۱۴۰۵/۰۶/۱۲)

> **از این‌جا ادامه بده.** این بخش را هر نشست آخر کار به‌روز کن.

| مرحله | وضعیت |
|---|---|
| ۱. باگ dropdown در `packages/core/ui` | ✅ انجام و با Playwright/مرورگر در ۱۳۶۶×۴۰۰ تأیید شد (`max-h` + `collisionPadding`) |
| ۲. layout‑14 + منو + منوی کاربر | ⚠️ **ناقص** — ۸ کامپوننت از ۱۷ کپی شده |
| ۳. products / categories / brands / inventory / barcode-assign | ✅ ساختار کارت واحد Metronic |
| ۴. pos / invoices / returns / shifts | ✅ |
| ۵. reports / settlement ×۲ / sponsors / exhibitions / import | ❌ **مانده** |
| ۶. users / profile / settings | ❌ **مانده** |

### مرحلهٔ ۲ چه چیزی کم دارد

`vendor/metronic/.../layout-14/components/` هفده فایل دارد، `apps/bazaar/components/layouts/layout-14/components/` هشت‌تا.
کپی‌نشده‌ها: `header-breadcrumbs.tsx` · `toolbar.tsx` · `toolbar-menu-mobile.tsx` · `sidebar-primary.tsx` ·
`sidebar-search.tsx` · `sidebar-communities.tsx` · `sidebar-resources-menu.tsx` · `sidebar-workspaces-menu.tsx`.
بعضی‌ها عمداً حذف شدند (سایدبار آیکون‌ریل، breadcrumb) و در کامنت فایل‌ها با دلیل ثبت‌اند؛
بقیه فقط کپی نشده‌اند. تصمیم با سعید: کپی شوند یا رسماً TODO بمانند.

### الگویی که در مرحلهٔ ۳ و ۴ تثبیت شد

مرجع: `store-inventory/tables/{product-list,order-list}.tsx`. **یک کارت واحد**، نه نوار جدا بالای کارت:

```tsx
<Card>
  <CardHeader className="py-3.5 flex-nowrap">
    <Tabs …/>                 {/* فقط اگر صفحه تب وضعیت دارد */}
    <CardToolbar><ListToolbar …/></CardToolbar>
  </CardHeader>
  <CardTable>…<DataGridTable /></CardTable>
  <CardFooter><DataGridPagination /></CardFooter>
</Card>
```

- جست‌وجو **همیشه** `ListToolbar` از `@atlas/ui` (قانون ۰) — نسخهٔ دست‌ساز ذره‌بین را بیرون فیلد می‌انداخت.
- جدول `table-fixed` است: هر ستون `size` صریح بخواهد، وگرنه دکمه‌های ستون آخر روی ستون‌های کناری می‌ریزند.
- گرید کارتیِ موبایل افزودهٔ بازار است (Metronic ندارد) — طبق قانون ۲ حفظ شد و داخل همان کارت رفت.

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
| `exhibitions` (جدید، ۱۴۰۵/۰۶/۱۲) | `C/category-list` + `C/components/category-form-sheet.tsx` |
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
۱. باگ dropdown در packages/core/ui  ← ✅
۲. layout-14 کامل + منو + منوی کاربر ← ⚠️ ناقص (بخش ۰)
۳. products / categories / brands / inventory / barcode-assign ← ✅
۴. pos / invoices / returns / shifts ← ✅
۵. reports / settlement ×۲ / sponsors / exhibitions / import ← ❌ بعدی
۶. users / profile / settings ← ❌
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

**`data-testid`های حیاتی:** `pos-barcode-input` · `pos-payable` · `settings-new-exhibition`

> ⚠️ `pos-stale-shift` و `stale-shift-notice` **حذف شدند** (۱۴۰۵/۰۶/۱۲) — شیفت خودکار شد و
> آن هشدارها دیگر رندر نمی‌شوند. اگر تستی به آن‌ها وابسته است باید به‌روز شود.

---

## ۶-ب. آنچه در این فاز از حالت «دست‌نزن» درآمد

سه چیز که سند اولیه فریزشان کرده بود، به درخواست صریح سعید عوض شدند. اگر بعداً کسی
سند بالا را بخواند و این‌ها را «نقض خط قرمز» بداند، این‌جا دلیلشان ثبت است:

| چه چیزی | چه شد | کجا |
|---|---|---|
| باز/بستن دستی شیفت | خودکار شد: اولین فاکتور/پیش‌فاکتور هر کاربر شیفت را باز می‌کند؛ شیفت جامانده در **پایان روزِ خودش** بسته می‌شود (بستن تنبل، بدون cron) | [`lib/shift/ensure-open-shift.ts`](../../../apps/bazaar/lib/shift/ensure-open-shift.ts) |
| انتخاب نمایشگاه سر صندوق | حذف شد — «بدون کد ملی عادی، با کد ملی نمایشگاهی». دورهٔ جاری فقط از تنظیمات؛ مدیریت نمایشگاه‌ها در `/exhibitions` | `pos/page.tsx`, `app/(protected)/exhibitions/` |
| `POST /api/invoices` | یک خط `ensureOpenShift` داخل تراکنش + شاخهٔ DRAFT حالا `beneficiaryId` را ثبت می‌کند (بدون مصرف سقف) | `app/api/invoices/route.ts` |

**بند ب-۳ همچنان پابرجاست:** سقف شرکت پشتیبان **فقط** با فاکتور CONFIRMED مصرف می‌شود.
`linkBeneficiaryWithoutConsuming` عمداً `usedCeiling` را دست نمی‌زند — فقط ردیف مرجع
(سازمان، نمایشگاه، کد ملی) را می‌سازد تا کد ملی جایی برای ذخیره‌شدن داشته باشد،
چون `Invoice` ستون `nationalId` ندارد.

---

## ۶-ج. دو سازوکار تازه که باید بشناسی

### ذخیرهٔ خودکار سبد — بیمهٔ قطعی برق
[`app/api/invoices/autosave/route.ts`](../../../apps/bazaar/app/api/invoices/autosave/route.ts)

- صفحهٔ فروش هر **۶۰ ثانیه** سبد جاری را ذخیره می‌کند.
- شمارهٔ ردیف `AUTO-<tabId>` است — **غیرعددی**، و تولیدکنندهٔ شمارهٔ فاکتور فقط روی
  `number ~ '^[0-9]+$'` بیشینه می‌گیرد، پس شمارهٔ فاکتور مصرف نمی‌شود.
- `tabId` در `sessionStorage` است: هر تب یک ردیف، رفرشِ همان تب همان ردیف را ادامه می‌دهد.
- بعد از ثبت فاکتور واقعی، کلاینت ردیف را با `DELETE /api/invoices/autosave?tabId=…` پاک می‌کند.

### «اصلاح/ادامه خرید»
- فهرست فاکتورها روی پیش‌فاکتور دو دکمه دارد: **پرداخت** (تأیید + همان دیالوگ پرداخت
  صفحهٔ فروش) و **اصلاح/ادامه خرید** (`/pos?resume=<id>`).
- صفحهٔ فروش اقلام، کد ملی، شرکت پشتیبان، موبایل و تخفیف دستی را برمی‌گرداند.
  کد ملی و شرکت پشتیبان از رابطهٔ `beneficiary` می‌آیند، نه از ستون مستقل.
- بعد از ثبت مجدد، پیش‌فاکتور قبلی با `POST /api/invoices/[id]/discard` حذف می‌شود
  (فقط DRAFT، بدون پرداخت، بدون مصرف سقف).

> ⚠️ `resume` حتماً با `useSearchParams` خوانده شود نه `window.location.search`. یک بار با
> دومی نوشته شد: با لود مستقیم کار می‌کرد ولی با کلیک روی لینکِ فهرست (ناوبری سمت‌کلاینت)
> سبد خالی می‌ماند. به همین دلیل صفحه یک `<Suspense>` دور خودش دارد.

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

- [x] باگ dropdown رفع و با viewport کوتاه تأیید شد
- [ ] هر ۲۱ صفحه روی layout‑14، هر فایل کپی‌شده با `// Source: vendor/metronic/...`
      ← ۸ صفحه انجام شد (بخش ۰)، بقیه مانده
- [x] هیچ المان Metronic حذف نشده (بلااستفاده‌ها `{/* TODO */}`)
- [x] import فقط از `@atlas/ui`؛ هیچ `components/ui/*` محلی ساخته نشده
- [x] `tsc --noEmit` + `vitest run` + `eslint` پاک در bazaar (۱۰۷/۱۰۷ تست)
- [x] چرخهٔ فروش زنده تست شد: اسکن → سبد → ثبت فاکتور → فیش

---

## ۹. دیپلوی

```bash
./scripts/deploy/deploy-onprem-remote.sh bazaar --yes
```

- **میزبان عوض شده:** `etebar-onprem` (192.168.100.70) دیگر جواب نمی‌دهد. سرور روی
  `etebar-tavonigas` (10.0.1.1، هاست‌نیم `server01-tavonigas`) است. اسکریپت به‌روز شد و با
  `ATLAS_ONPREM_SSH_HOST` قابل override است.
- اسکریپت فقط **فایل‌های تحت گیت** را می‌فرستد (`git ls-files`) — پس قبل از دیپلوی باید
  کامیت کرده باشی، وگرنه فایل‌های جدید اصلاً منتقل نمی‌شوند.
- جزئیات کامل: [`docs/core/ops/ONPREM_REMOTE_BUILD.md`](../../core/ops/ONPREM_REMOTE_BUILD.md)

### ⚠️ وضعیت پروداکشن — ۱۴۰۵/۰۶/۱۲

دیپلوی دوم **ناتمام ماند**: ایمیج ساخته شد ولی کانتینر عوض نشد (نشست وسط کار قطع شد).

| | |
|---|---|
| کانتینر در حال اجرا | ایمیج `15e5156953a6` — از کامیت `a0ba126b` |
| ایمیج ساخته‌شده و بلااستفاده | `06d787185b4a` — شامل کامیت `5eab99ea` |

یعنی **رفع باگِ «برنگشتن کد ملی در ادامه خرید» هنوز روی پروداکشن نیست.** سورس روی سرور
همگام است، فقط bring-up لازم دارد:

```bash
./scripts/deploy/deploy-onprem-remote.sh bazaar --yes --no-sync
```
