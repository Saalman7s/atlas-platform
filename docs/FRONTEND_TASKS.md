# Frontend Tasks — Etebar

> آخرین بروزرسانی: همزمان با کامیت‌ها به‌روز می‌شود.

---

## Task 1 — RTL Header Fix
**وضعیت:** ⬜ TODO

مشکل: المان‌های هدر (breadcrumb سمت چپ، user menu سمت چپ) RTL نیستند.

### اقدامات:
- [ ] `header.tsx`: بخش mobile را از `side="right"` به `side="left"` تغییر بده (در RTL sidebar باید از چپ باز بشه)
- [ ] بررسی کن که `ms-auto` روی آیکون‌ها درست است
- [ ] `header-breadcrumb.tsx`: جهت chevron برای RTL درست باشد

---

## Task 2 — Dark / Light / System Theme
**وضعیت:** ⬜ TODO

مشکل: پروژه `ThemeProvider` ندارد و dark mode کار نمی‌کند.

### اقدامات:
- [ ] نصب `next-themes` (اگر نیست)
- [ ] ایجاد `providers/theme-provider.tsx` (مدل shaback)
- [ ] اضافه کردن `ThemeProvider` به `app/providers.tsx`
- [ ] اضافه کردن `suppressHydrationWarning` به `<html>` در `app/layout.tsx` ← موجود است
- [ ] اضافه کردن theme submenu به `header-user-menu.tsx`:
  - روشن (Sun)
  - تاریک (Moon)
  - سیستم (MonitorCog)
  با `DropdownMenuRadioGroup` + `useTheme` (مدل shaback `user-dropdown-menu.tsx`)

---

## Task 3 — Metronic Search/Filter Bar (همه صفحات لیستی)
**وضعیت:** ⬜ TODO

مدل: `metronic/app/(protected)/network/user-table/team-crew/components/users.tsx`

### کامپوننت مشترک:
- [ ] ایجاد `components/common/list-toolbar.tsx`
  - Props: `search`, `onSearch`, `filters[]`, `activeFilters`, `onFilterChange`
  - UI: Input با آیکون Search در سمت start + دکمه X + Popover فیلتر (Checkbox + count)
  - استایل دقیقاً مطابق مترونیک

### صفحات که باید ListToolbar دریافت کنند:
- [ ] `app/dashboard/personnel/page.tsx`
- [ ] `app/dashboard/suppliers/page.tsx`
- [ ] `app/dashboard/contracts/page.tsx`
- [ ] `app/dashboard/credits/page.tsx`
- [ ] `app/dashboard/installments/page.tsx`
- [ ] `app/dashboard/expenses/page.tsx`
- [ ] `app/dashboard/users/page.tsx`

---

## Task 4A — Personnel Profile Page (user-profile pattern)
**وضعیت:** ⬜ TODO

مدل: `metronic/app/(protected)/account/home/user-profile/`
مرجع پیاده‌سازی: `shaback/frontend/app/(protected)/account/home/edit-profile/`

### اقدامات:
- [ ] کپی components از metronic user-profile: `basic-settings`, `personal-info`, `work`, `connections`
- [ ] ایجاد `app/dashboard/personnel/[id]/components/` و adapt با داده‌های پرسنل
- [ ] تب‌بندی: اطلاعات پایه / اطلاعات شغلی / تاریخچه اعتبار / اقساط
- [ ] فرم ویرایش با قابلیت ذخیره (PATCH به API)
- [ ] آپلود تصویر پرسنل (اختیاری، cover later اگر API نداشت)

---

## Task 4B — Supplier Profile Page (company-profile pattern)
**وضعیت:** ⬜ TODO

مدل: `metronic/app/(protected)/account/home/company-profile/`

### اقدامات:
- [ ] کپی components: `general-info`, `branding`, `members`, `account-settings`
- [ ] ایجاد `app/dashboard/suppliers/[id]/components/` و adapt
- [ ] تب‌بندی: اطلاعات کلی / قراردادها / معرفی‌نامه‌ها / هزینه‌ها
- [ ] فرم ویرایش با ذخیره

---

## Task 5 — Dashboard Page (Metronic store-admin/dashboard)
**وضعیت:** ⬜ TODO

مدل: `metronic/app/(protected)/store-admin/dashboard/`
کامپوننت‌ها: `bestsellers`, `inventory-summary`, `orders`, `recent-orders`, `sales-activity`, `total-asset-value`

### اقدامات:
- [ ] کپی کامپوننت‌های dashboard مترونیک به `app/dashboard/_components/metronic/`
- [ ] Adapt کردن هر کامپوننت با داده‌های واقعی پروژه:
  - `total-asset-value` → خلاصه کل اعتبارات + بدهی‌ها
  - `sales-activity` → نمودار اقساط ماهانه (recharts/chart)
  - `orders` → آخرین درخواست‌های اعتبار
  - `recent-orders` → اقساط نزدیک سررسید
  - `inventory-summary` → آمار پرسنل / فروشگاه / قرارداد
  - `bestsellers` → فروشگاه‌های برتر بر اساس حجم اعتبار
- [ ] API endpoint جدید: `GET /api/dashboard` با داده‌های کامل
- [ ] نمودار با `recharts` (موجود در metronic)

---

## Task 6 — موارد بعدی (اضافه می‌شود)
**وضعیت:** ⬜ TODO

---

## نکات کلی
- همه صفحات از dual-Container pattern استفاده کنند
- فونت Vazirmatn (پیاده شده)
- RTL: از `start`/`end` به جای `left`/`right`
- Token limit: هر patch حداکثر ۱۲۰۰ توکن
- پس از هر task کامیت بزن با format: `feat(ui): ...`

