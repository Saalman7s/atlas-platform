# Frontend Tasks — Etebar

> آخرین بروزرسانی: همزمان با کامیت‌ها به‌روز می‌شود.

---

## Task 1 — RTL Header Fix
**وضعیت:** ⬜ TODO

مشکل: المان‌های هدر (breadcrumb سمت چپ، user menu سمت چپ) RTL نیستند.

### اقدامات:
- [ ] `header.tsx`: بخش mobile را از `side="right"` به `side="left"` تغییر بده
- [ ] بررسی کن که `ms-auto` روی آیکون‌ها درست است
- [ ] `header-breadcrumb.tsx`: جهت chevron برای RTL درست باشد

---

## Task 2 — Dark / Light / System Theme
**وضعیت:** ⬜ TODO

- [ ] نصب `next-themes`
- [ ] ایجاد `providers/theme-provider.tsx`
- [ ] اضافه کردن `ThemeProvider` به `app/providers.tsx`
- [ ] theme submenu در `header-user-menu.tsx` (Sun / Moon / MonitorCog)

---

## Task 3 — Metronic Search/Filter Bar (همه صفحات لیستی)
**وضعیت:** ⬜ TODO

- [ ] `components/common/list-toolbar.tsx`
- [ ] `app/dashboard/personnel/page.tsx`
- [ ] `app/dashboard/suppliers/page.tsx`
- [ ] `app/dashboard/contracts/page.tsx`
- [ ] `app/dashboard/credits/page.tsx`
- [ ] `app/dashboard/installments/page.tsx`
- [ ] `app/dashboard/expenses/page.tsx`
- [ ] `app/dashboard/users/page.tsx`

---

## Task 4A — Personnel Profile Page
**وضعیت:** ✅ DONE

### صفحه نمایش — الگو: `public-profile/profiles/default`
- [x] `components/common/user-hero.tsx` — hero banner با تصویر + نام + اطلاعات تماس
- [x] `[id]/_components/about-card.tsx` — کارت About (جنسیت، تولد، موبایل، آدرس)
- [x] `[id]/_components/work-experience-card.tsx` — واحد/پست/استخدام/مالی/بانکی
- [x] `[id]/_components/credit-table-card.tsx` — جدول درخواست‌های اعتبار
- [x] `[id]/page.tsx` — UserHero + Navbar + grid 1/3 + 2/3

### صفحه ویرایش — الگو: `account/home/user-profile`
- [x] `[id]/_components/personal-info-edit.tsx` — کارت جدولی با SquarePen inline-edit
- [x] `[id]/_components/work-info-edit.tsx` — کارت جدولی با SquarePen inline-edit
- [x] `[id]/edit/page.tsx` — Toolbar + grid دوستونه + کارت‌های inline-edit

---

## Task 4B — Supplier Profile Page
**وضعیت:** ⬜ TODO

مدل: `metronic/app/(protected)/account/home/company-profile/`

- [ ] کپی components: `general-info`, `branding`, `members`, `account-settings`
- [ ] ایجاد `app/dashboard/suppliers/[id]/components/` و adapt
- [ ] تب‌بندی: اطلاعات کلی / قراردادها / معرفی‌نامه‌ها / هزینه‌ها

---

## Task 5 — Dashboard Page
**وضعیت:** ⬜ TODO

مدل: `metronic/app/(protected)/store-admin/dashboard/`

- [ ] کپی کامپوننت‌های dashboard به `app/dashboard/_components/metronic/`
- [ ] total-asset-value / sales-activity / orders / recent-orders / inventory-summary / bestsellers
- [ ] `GET /api/dashboard`

---

## نکات کلی
- همه صفحات از dual-Container pattern استفاده کنند
- فونت Vazirmatn (پیاده شده)
- RTL: از `start`/`end` به جای `left`/`right`
- Token limit: هر patch حداکثر ۱۲۰۰ توکن
