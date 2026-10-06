# صفحات Account — راهنمای پیاده‌سازی

> تاریخ: 1404/02/08
> مرجع: تسک‌های #29 تا #34 در MVP_FINAL_TASKS.md

---

## 📋 خلاصه تسک‌ها

تمام صفحات account باید بر اساس template‌های Metronic بازنویسی شوند تا consistency و کیفیت بصری حفظ شود.

| # | صفحه | Template Metronic | وضعیت | تخمین |
|---|------|-------------------|-------|-------|
| 29 | `account/profile/edit` | `account/home/user-profile` | ⏳ Pending | 3 ساعت |
| 30 | `account/security` | `account/security/overview` | ⏳ Pending | 2 ساعت |
| 31 | `account/connections` | `account/security/privacy-settings` | ⏳ Pending | 2 ساعت |
| 32 | `account/notifications` | `account/notifications` | ⏳ Pending | 2 ساعت |
| 33 | `account/preferences` | `account/appearance` | ⏳ Pending | 2 ساعت |
| 34 | `account/activity` | `account/activity` | ⏳ Pending | 2 ساعت |

---

## 🎯 تسک #29: account/profile/edit

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/user-profile/
```

### ویژگی‌های مورد نیاز
- ✅ فرم ویرایش اطلاعات شخصی (نام، نام خانوادگی، ایمیل، شماره تلفن)
- ✅ آپلود و تغییر آواتار
- ✅ پیش‌نمایش آواتار
- ✅ دکمه حذف آواتار
- ✅ Validation با react-hook-form + zod
- ✅ نمایش پیام موفقیت/خطا

### API Endpoints مورد نیاز
```typescript
GET /api/v1/users/me
PUT /api/v1/users/me
POST /api/v1/users/me/avatar
DELETE /api/v1/users/me/avatar
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/account/profile/edit/
├── page.tsx
├── content.tsx
├── components/
│   ├── avatar-upload.tsx
│   └── profile-form.tsx
└── types.ts
```

---

## 🔒 تسک #30: account/security

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/security/overview/
```

### ویژگی‌های مورد نیاز
- ✅ نمایش وضعیت امنیتی (Security Score)
- ✅ لیست دستگاه‌های فعال (Active Sessions)
- ✅ تاریخچه ورود (Login History)
- ✅ تنظیمات 2FA (به زودی)
- ✅ تغییر رمز عبور
- ✅ دکمه خروج از همه دستگاه‌ها

### API Endpoints مورد نیاز
```typescript
GET /api/v1/account/security/overview
GET /api/v1/account/security/sessions
DELETE /api/v1/account/security/sessions/{session_id}
DELETE /api/v1/account/security/sessions/all
POST /api/v1/account/security/change-password
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/account/security/
├── page.tsx
├── components/
│   ├── security-score.tsx
│   ├── active-sessions.tsx
│   ├── login-history.tsx
│   └── change-password-form.tsx
└── types.ts
```

---

## 🔗 تسک #31: account/connections

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/security/privacy-settings/
```

### ویژگی‌های مورد نیاز
- ✅ لیست اتصالات OAuth (GAP، Bale، Eitaa)
- ✅ وضعیت هر اتصال (Connected / Disconnected)
- ✅ دکمه اتصال/قطع اتصال
- ✅ تاریخ آخرین استفاده
- ✅ نمایش permissions هر اتصال

### API Endpoints مورد نیاز
```typescript
GET /api/v1/account/identities
POST /api/v1/account/identities/link/{provider}
DELETE /api/v1/account/identities/{identity_id}
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/account/connections/
├── page.tsx
├── components/
│   ├── connection-card.tsx
│   └── connection-list.tsx
└── types.ts
```

---

## 🔔 تسک #32: account/notifications

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/notifications/
```

### ویژگی‌های مورد نیاز
- ✅ تنظیمات اعلان‌های ایمیل
- ✅ تنظیمات اعلان‌های پوش (به زودی)
- ✅ تنظیمات اعلان‌های SMS (به زودی)
- ✅ دسته‌بندی اعلان‌ها (پست‌ها، کانال‌ها، تیم، پرداخت)
- ✅ Toggle برای فعال/غیرفعال کردن هر دسته
- ✅ نمایش پیام "به زودی" برای قابلیت‌های آینده

### API Endpoints مورد نیاز
```typescript
GET /api/v1/account/notification-preferences
PUT /api/v1/account/notification-preferences
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/account/notifications/
├── page.tsx
├── components/
│   ├── notification-category.tsx
│   └── notification-toggle.tsx
└── types.ts
```

---

## 🎨 تسک #33: account/preferences

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/appearance/
```

### ویژگی‌های مورد نیاز
- ✅ انتخاب تم (Light / Dark / System)
- ✅ انتخاب زبان (فارسی / English)
- ✅ تنظیمات برندینگ (فقط برای پلن Pro) — Lock با badge
- ✅ انتخاب فونت (Vazir / IRANSans)
- ✅ تنظیمات نمایش (Compact / Comfortable)

### API Endpoints مورد نیاز
```typescript
GET /api/v1/account/preferences
PUT /api/v1/account/preferences
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/account/preferences/
├── page.tsx
├── components/
│   ├── theme-selector.tsx
│   ├── language-selector.tsx
│   ├── branding-settings.tsx (locked for non-Pro)
│   └── display-settings.tsx
└── types.ts
```

---

## 📊 تسک #34: account/activity

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/activity/
```

### ویژگی‌های مورد نیاز
- ✅ Timeline فعالیت‌های اخیر
- ✅ فیلتر بر اساس نوع فعالیت (Login، Post، Channel، Workspace)
- ✅ فیلتر بر اساس تاریخ
- ✅ نمایش IP و User-Agent
- ✅ نمایش تاریخ جلالی
- ✅ Pagination

### API Endpoints مورد نیاز
```typescript
GET /api/v1/account/activity?type={type}&from={date}&to={date}&page={page}
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/account/activity/
├── page.tsx
├── components/
│   ├── activity-timeline.tsx
│   ├── activity-item.tsx
│   └── activity-filters.tsx
└── types.ts
```

---

## 📝 چک‌لیست پیاده‌سازی

برای هر صفحه:

- [ ] کپی template از Metronic
- [ ] تغییر import paths به `@/`
- [ ] جایگزینی محتوای demo با محتوای واقعی
- [ ] اتصال به API endpoints
- [ ] اعمال RTL
- [ ] تبدیل تاریخ‌ها به جلالی
- [ ] اضافه کردن validation
- [ ] تست در حالت Light/Dark
- [ ] تست responsive (mobile/tablet/desktop)
- [ ] بررسی accessibility
- [ ] `npx tsc --noEmit` بدون خطا

---

## 🔗 فایل‌های مرتبط

- `docs/TEMPLATE.md` — راهنمای استفاده از Metronic
- `docs/MVP_FINAL_TASKS.md` — لیست کامل تسک‌ها
- `docs/coding_standards.md` — استانداردهای کدنویسی
- `docs/comment_style.md` — قوانین کامنت‌گذاری

---

**تاریخ ایجاد:** 1404/02/08
**وضعیت:** 📋 Planning
