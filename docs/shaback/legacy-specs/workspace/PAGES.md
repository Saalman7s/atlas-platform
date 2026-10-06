# صفحات Workspace — راهنمای پیاده‌سازی

> تاریخ: 1404/02/15
> مرجع: تسک‌های #35 تا #42 در MVP_FINAL_TASKS.md

---

## 📋 خلاصه تسک‌ها

| # | صفحه | Template Metronic | وضعیت | تخمین |
|---|------|-------------------|-------|-------|
| 35 | `workspace/all` | `public-profile/network` | ⏳ Pending | 3 ساعت |
| 36 | `workspace/[id]` | `account/home/user-profile` | ⏳ Pending | 3 ساعت |
| 37 | `workspace/create` | — | ⏳ Pending | 2 ساعت |
| 38 | `workspace/members` | `network/user-cards/team-crew` | ⏳ Pending | 3 ساعت |
| 39 | `workspace/teams` | `public-profile/projects/2-columns` | ⏳ Pending | 3 ساعت |
| 40 | `workspace/teams/[id]` | `public-profile/profiles/creator` | ⏳ Pending | 3 ساعت |
| 41 | `workspace/teams/[id]/members` | `network/user-cards/mini-cards` | ⏳ Pending | 2 ساعت |
| 42 | `workspace/[id]/org` | `public-profile/profiles/company` | ⏳ Pending | 3 ساعت |

---

## 🏢 تسک #35: workspace/all

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/network/
```

### ویژگی‌های مورد نیاز
- ✅ لیست تمام محیط‌های کاری کاربر
- ✅ نمای کارت (Card View) — پیش‌فرض
- ✅ نمای لیست (List View)
- ✅ فیلتر بر اساس نوع (Personal / Team / Organization)
- ✅ جستجو بر اساس نام
- ✅ مرتب‌سازی (جدیدترین، قدیمی‌ترین، نام)
- ✅ نمایش تعداد اعضا و کانال‌ها در هر workspace
- ✅ دکمه ایجاد workspace جدید

### API Endpoints مورد نیاز
```typescript
GET /api/v1/workspaces?type={type}&search={query}&sort={field}
POST /api/v1/workspaces
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/workspace/all/
├── page.tsx
├── content.tsx
├── components/
│   ├── workspace-card.tsx
│   ├── workspace-list-item.tsx
│   ├── view-toggle.tsx
│   └── filters.tsx
└── types.ts
```

---

## 📊 تسک #36: workspace/[id]

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/user-profile/
```

### ویژگی‌های مورد نیاز
- ✅ نمایش اطلاعات کامل workspace (نام، لوگو، توضیحات، نوع)
- ✅ آمار کلی (تعداد اعضا، کانال‌ها، پست‌ها)
- ✅ لیست اعضای اخیر (با لینک به صفحه members)
- ✅ لیست کانال‌های اخیر (با لینک به صفحه channels)
- ✅ لیست تیم‌ها (با لینک به صفحه teams)
- ✅ فعالیت‌های اخیر (Timeline)
- ✅ دکمه‌های عملیات (ویرایش، تنظیمات، حذف)

### API Endpoints مورد نیاز
```typescript
GET /api/v1/workspaces/{workspace_id}
GET /api/v1/workspaces/{workspace_id}/stats
GET /api/v1/workspaces/{workspace_id}/recent-activity
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/workspace/[id]/
├── page.tsx
├── components/
│   ├── workspace-header.tsx
│   ├── workspace-stats.tsx
│   ├── recent-members.tsx
│   ├── recent-channels.tsx
│   ├── recent-teams.tsx
│   └── activity-timeline.tsx
└── types.ts
```

---

## ➕ تسک #37: workspace/create

### مرجع Metronic
بازطراحی بر اساس الگوی موجود در پروژه

### ویژگی‌های مورد نیاز
- ✅ فرم ایجاد workspace (نام، توضیحات، نوع)
- ✅ آپلود لوگو (اختیاری)
- ✅ انتخاب نوع workspace (Personal / Team / Organization)
- ✅ Validation با react-hook-form + zod
- ✅ پیش‌نمایش لوگو
- ✅ دکمه ایجاد و انصراف

### API Endpoints مورد نیاز
```typescript
POST /api/v1/workspaces
POST /api/v1/workspaces/{workspace_id}/logo
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/workspace/create/
├── page.tsx
├── content.tsx
├── components/
│   ├── workspace-form.tsx
│   └── logo-upload.tsx
└── types.ts
```

---

## 👥 تسک #38: workspace/members

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-cards/team-crew/
```

### ویژگی‌های مورد نیاز
- ✅ لیست اعضای workspace
- ✅ نمای کارت (Card View)
- ✅ نمایش نقش هر عضو (Owner / Admin / Member)
- ✅ فیلتر بر اساس نقش
- ✅ جستجو بر اساس نام
- ✅ دکمه دعوت عضو جدید
- ✅ دکمه‌های عملیات (ویرایش نقش، حذف)
- ✅ Empty state برای workspace بدون عضو

### API Endpoints مورد نیاز
```typescript
GET /api/v1/workspaces/{workspace_id}/members
POST /api/v1/workspaces/{workspace_id}/members/invite
PUT /api/v1/workspaces/{workspace_id}/members/{user_id}
DELETE /api/v1/workspaces/{workspace_id}/members/{user_id}
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/workspace/members/
├── page.tsx
├── content.tsx
├── components/
│   ├── member-card.tsx
│   ├── invite-dialog.tsx
│   ├── role-selector.tsx
│   └── empty-state.tsx
└── types.ts
```

---

## 🏆 تسک #39: workspace/teams

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/projects/2-columns/
```

### ویژگی‌های مورد نیاز
- ✅ لیست تیم‌های workspace
- ✅ نمای 2 ستونه
- ✅ نمایش تعداد اعضای هر تیم
- ✅ فیلتر و جستجو
- ✅ دکمه ایجاد تیم جدید
- ✅ Empty state برای workspace بدون تیم

### API Endpoints مورد نیاز
```typescript
GET /api/v1/workspaces/{workspace_id}/teams
POST /api/v1/workspaces/{workspace_id}/teams
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/workspace/teams/
├── page.tsx
├── content.tsx
├── components/
│   ├── team-card.tsx
│   ├── create-team-dialog.tsx
│   └── empty-state.tsx
└── types.ts
```

---

## 🎯 تسک #40: workspace/teams/[id]

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/creator/
```

### ویژگی‌های مورد نیاز
- ✅ نمایش اطلاعات تیم (نام، توضیحات، تعداد اعضا)
- ✅ لیست اعضای تیم
- ✅ لیست کانال‌های اختصاص داده شده به تیم
- ✅ دکمه‌های عملیات (ویرایش، حذف)
- ✅ دکمه افزودن عضو

### API Endpoints مورد نیاز
```typescript
GET /api/v1/teams/{team_id}
GET /api/v1/teams/{team_id}/members
PUT /api/v1/teams/{team_id}
DELETE /api/v1/teams/{team_id}
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/workspace/teams/[id]/
├── page.tsx
├── components/
│   ├── team-header.tsx
│   ├── team-members.tsx
│   └── team-channels.tsx
└── types.ts
```

---

## 👤 تسک #41: workspace/teams/[id]/members

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-cards/mini-cards/
```

### ویژگی‌های مورد نیاز
- ✅ لیست اعضای تیم (Mini Cards)
- ✅ نمایش نقش هر عضو در تیم
- ✅ دکمه افزودن عضو
- ✅ دکمه حذف عضو

### API Endpoints مورد نیاز
```typescript
GET /api/v1/teams/{team_id}/members
POST /api/v1/teams/{team_id}/members
DELETE /api/v1/teams/{team_id}/members/{user_id}
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/workspace/teams/[id]/members/
├── page.tsx
├── components/
│   ├── member-mini-card.tsx
│   └── add-member-dialog.tsx
└── types.ts
```

---

## 🏛️ تسک #42: workspace/[id]/org

### مرجع Metronic
```
vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/company/
```

### ویژگی‌های مورد نیاز
- ✅ نمای سازمانی workspace (Organization Chart)
- ✅ نمایش ساختار سلسله مراتبی تیم‌ها
- ✅ نمایش اعضای هر تیم
- ✅ امکان کلیک روی هر تیم برای مشاهده جزئیات

### API Endpoints مورد نیاز
```typescript
GET /api/v1/workspaces/{workspace_id}/org-chart
```

### فایل‌های مورد نیاز
```
frontend/app/(protected)/workspace/[id]/org/
├── page.tsx
├── components/
│   ├── org-chart.tsx
│   └── org-node.tsx
└── types.ts
```

---

## 🔒 تسک #43: کنترل دسترسی صفحات Workspace

### توضیحات
پیاده‌سازی سیستم کنترل دسترسی برای صفحات workspace بر اساس نوع محیط کاری (Personal / Team / Organization)

### قوانین دسترسی

| نوع Workspace | `/workspace/members` | `/workspace/teams` |
|--------------|---------------------|-------------------|
| Personal | ❌ ندارد | ❌ ندارد |
| Team | ✅ دارد | ❌ ندارد |
| Organization | ✅ دارد | ✅ دارد |

### ویژگی‌های پیاده‌سازی شده

#### 1. کامپوننت Guard
- ✅ `WorkspaceAccessGuard` برای محافظت از صفحات
- ✅ بررسی نوع workspace فعال
- ✅ Redirect به `/workspace/all` در صورت عدم دسترسی
- ✅ نمایش toast با پیام مناسب
- ✅ دکمه "ارتقای محیط کاری" در toast
- ✅ جلوگیری از نمایش چندباره toast با `useRef`

#### 2. محافظت صفحات
- ✅ `/workspace/members` - محدود به Team و Organization
- ✅ `/workspace/teams` - محدود به Organization

#### 3. کنترل Navigation
- ✅ Sidebar menu - آیتم‌های قفل شده با آیکون قفل
- ✅ Navbar menu - جلوگیری از navigation با کلیک
- ✅ Direct URL access - redirect با toast

### فایل‌های ایجاد/تغییر شده

```
frontend/components/workspace/
├── workspace-access-guard.tsx (جدید)
└── README.md (جدید - مستندات)

frontend/app/(protected)/workspace/
├── members/page.tsx (به‌روزرسانی)
└── teams/page.tsx (به‌روزرسانی)

frontend/app/components/partials/navbar/
└── navbar-menu.tsx (به‌روزرسانی)
```

### تست‌های مورد نیاز
- [ ] تست با Personal workspace - عدم دسترسی به members و teams
- [ ] تست با Team workspace - دسترسی به members، عدم دسترسی به teams
- [ ] تست با Organization workspace - دسترسی کامل
- [ ] تست navigation از sidebar
- [ ] تست navigation از navbar
- [ ] تست direct URL access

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
- `docs/ACCOUNT_PAGES.md` — راهنمای صفحات Account
- `docs/coding_standards.md` — استانداردهای کدنویسی

---

**تاریخ ایجاد:** 1404/02/08
**آخرین به‌روزرسانی:** 1404/02/15 — اصلاح navbar صفحات account و ساختار منو
