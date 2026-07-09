# AGENT_TEMPLATE.md — قوانین سریع Metronic برای Agent
> خلاصه‌ی `docs/core/TEMPLATE.md` (1765 خط) | مرجع کامل: `docs/core/TEMPLATE.md`

---

## ⛔ قوانین سخت — نقض‌ناپذیر

| # | قانون | توضیح |
|---|-------|-------|
| 0 | **اول `packages/core/ui` را چک کن** | قبل از کپی هر کامپوننت از `vendor/metronic/`، اول در `packages/core/ui/components/ui` و `components/common` بگرد. اگر هست → از `@atlas/ui` ایمپورت کن، **هرگز کپی لوکال نساز**. اگر کامپوننت عمومی است (بدون منطق تجاری مخصوص یک اپ) → آن را در `packages/core/ui` اضافه کن، نه در اپ. جزئیات و وضعیت فعلی تکرارها: [`UI_CONSOLIDATION_PLAN.md`](./UI_CONSOLIDATION_PLAN.md) |
| 1 | **کپی، نه بازنویسی** | هر صفحه باید از معادل مترونیک در `vendor/metronic/` کپی شود |
| 2 | **هیچ چیز حذف نشود** | المان‌های بلااستفاده را با `{/* TODO */}` کامنت کن، حذف نکن |
| 3 | **ساختار فولدر مثل مترونیک** | فایل‌های کمکی (types, hooks, forms) کنار صفحه قرار بگیرند |
| 4 | **dependency‌ها کپی شوند** | کامپوننت ناموجود را از `vendor/metronic/.../components/` کپی کن |
| 5 | **import فقط از `@/components/ui/`** | هرگز از inline class یا `style={{}}` استفاده نکن |
| 6 | **رنگ از design token** | `text-foreground`, `bg-card`, `border-border` — نه رنگ هاردکد |
| 7 | **تاریخ همیشه جلالی** | `import { toJalali, toJalaliDateTime } from '@atlas/persian-date'` |
| 8 | **RTL: start/end** | `ps-4` نه `pl-4`، `me-2` نه `mr-2` |
| 9 | **مسیر مرجع در کامنت** | اول هر فایل کپی‌شده: `// Source: vendor/metronic/...` |
| 10 | **typecheck پاک** | `cd apps/etebar && npx tsc --noEmit` باید بدون خطا باشد |

---

## 🗂️ ساختار فولدر مترونیک (منابع اصلی)

```
vendor/metronic/
├── metronic-tailwind-react-demos/          ← مرجع اول (Next.js کامل)
│   ├── app/(protected)/
│   │   ├── user-management/users/          → لیست + جزئیات کاربر
│   │   ├── account/home/                   → پروفایل + تنظیمات
│   │   ├── store-admin/                    → داشبورد KPI + جدول
│   │   └── public-profile/                 → پروفایل عمومی
│   └── components/ui/                      → کامپوننت‌های پایه
├── metronic-tailwind-react-concepts/       ← مرجع دوم (CRM, Inventory)
│   └── app/{crm,store-inventory,mail}/
├── metronic-tailwind-react-starter-kit/    ← layout‌های آماده (37 مدل)
└── metronic-tailwind-html-demos/           ← مرجع بصری HTML
```

---

## 🗺️ نگاشت صفحه → مرجع مترونیک

| صفحه etebar | مرجع مترونیک |
|-------------|--------------|
| لیست کاربران/پرسنل | `user-management/users/` |
| جزئیات + تب‌ها | `user-management/users/[id]/` |
| پروفایل عمومی | `public-profile/profiles/default/` |
| پروفایل شرکت/تأمین‌کننده | `account/home/company-profile/` |
| ویرایش پروفایل | `account/home/user-profile/` |
| داشبورد KPI | `store-admin/` |
| فرم ایجاد/ویرایش (Sheet) | `store-inventory/components/product-form-sheet.tsx` |
| import فایل | `account/members/import-members/` |
| تنظیمات | `account/home/settings-*` |
| صفحه 404 | `error/error-404.html` |
| صفحه 500 | `error/error-500.html` |

---

## 📐 ساختار فایل‌های استاندارد

### صفحه لیستی
```
feature/
├── page.tsx              ← Container + Toolbar + <FeatureList />
├── components/
│   ├── feature-list.tsx  ← DataGrid + search + filter + pagination
│   └── feature-add-dialog.tsx
├── constants/
│   └── status.tsx        ← badge رنگ‌ها بر اساس وضعیت
└── forms/
    └── feature-schema.ts ← zod schema
```

### صفحه جزئیات (Detail + Tabs)
```
[id]/
├── layout.tsx       ← Toolbar + UserHero + Tabs navigation
├── page.tsx         ← محتوای تب پیش‌فرض
├── [tab]/page.tsx   ← محتوای تب‌های دیگر
└── components/
    └── feature-context.tsx  ← React context برای share داده بین تب‌ها
```

---

## 🧱 کامپوننت‌های پایه — خلاصه استفاده

### Button
```tsx
// variants: primary | mono | destructive | secondary | outline | dashed | ghost | dim | foreground | inverse
// ⚠️ success و warning وجود ندارد — از secondary یا outline استفاده کن
// size: lg | md (default) | sm | icon
<Button variant="primary" size="md">افزودن</Button>
```

### Badge
```tsx
// variants: primary | secondary | destructive | outline | success | warning | info | ...
// ✅ success و warning در Badge معتبر هستند
<Badge variant="success">فعال</Badge>
```

### DataGrid (جدول سمت‌سرور)
```tsx
import { DataGrid } from '@/components/ui/data-grid'
// مرجع: vendor/metronic/.../components/ui/data-grid.tsx
// الزامی: columns, data, pagination, onFetchData
// پشتیبانی: loading, rowSelect, toolbar slot
```

### Container + Toolbar (الگوی هر صفحه)
```tsx
<Container>
  <Toolbar>
    <ToolbarHeading>
      <ToolbarTitle>عنوان صفحه</ToolbarTitle>
    </ToolbarHeading>
    <ToolbarActions>
      <Button variant="primary">افزودن</Button>
    </ToolbarActions>
  </Toolbar>
</Container>
<Container>
  {/* محتوای اصلی */}
</Container>
```

### Sheet (Drawer/فرم)
```tsx
// side: "left" برای فرم‌ها | "right" برای sidebar موبایل (RTL)
<Sheet open={open} onOpenChange={setOpen}>
  <SheetContent side="left">
    <SheetHeader><SheetTitle>عنوان</SheetTitle></SheetHeader>
    <SheetBody>...</SheetBody>  {/* اسکرول‌پذیر */}
    <SheetFooter>...</SheetFooter>
  </SheetContent>
</Sheet>
```

### Dialog
```tsx
<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent>
    <DialogHeader><DialogTitle>عنوان</DialogTitle></DialogHeader>
    <DialogBody>...</DialogBody>
    <DialogFooter>
      <Button variant="outline" onClick={() => setOpen(false)}>لغو</Button>
      <Button variant="primary">تأیید</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

### AlertDialog (تأیید/حذف)
```tsx
<AlertDialog open={open} onOpenChange={setOpen}>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>حذف رکورد</AlertDialogTitle>
      <AlertDialogDescription>آیا مطمئنید؟</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>لغو</AlertDialogCancel>
      <AlertDialogAction onClick={handleDelete}>حذف</AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

### Toast (Sonner)
```tsx
import { toast } from 'sonner'
// در layout.tsx: <Toaster richColors position="top-left" />
toast.success('عملیات موفق')
toast.error('خطا رخ داد')
// ✅ الگوی توصیه‌شده مترونیک: toast با Alert component داخلش
```

### Tabs
```tsx
// variant: default | underline | pills (default: "underline" در صفحات جزئیات)
<Tabs defaultValue="tab1">
  <TabsList>
    <TabsTrigger value="tab1">تب اول</TabsTrigger>
  </TabsList>
  <TabsContent value="tab1">محتوا</TabsContent>
</Tabs>
```

### KeenIcons
```tsx
import { KeenIcon } from '@/components/keenicons'
<KeenIcon icon="user" className="size-4" />
// آیکون‌ها: user | trash | pencil | plus | search | filter | download | ...
// مرجع: vendor/metronic/.../components/keenicons/
```

---

## 🌐 قوانین RTL (فارسی)

| ❌ اشتباه | ✅ درست |
|-----------|---------|
| `pl-4`, `pr-4` | `ps-4`, `pe-4` |
| `ml-2`, `mr-2` | `ms-2`, `me-2` |
| `left-0`, `right-0` | `start-0`, `end-0` |
| `text-left` | `text-start` |
| `ChevronRight` در breadcrumb | `ChevronLeft` |
| `toLocaleDateString('fa-IR')` | `toJalali(date)` |
| Sheet `side="right"` برای فرم | Sheet `side="left"` |

---

## 🪜 فرآیند پیاده‌سازی صفحه جدید (10 گام)

```
۱. تعیین نوع صفحه: لیست | جزئیات | فرم | داشبورد | گزارش
۲. پیدا کردن مرجع: react-demos → react-concepts → html-demos
۳. مطالعه ساختار: فایل‌ها، import‌ها، dependency‌ها
۴. ایجاد ساختار فولدر مشابه در پروژه
۵. کپی page.tsx → تغییر import path به @/ aliases
۶. کپی کامپوننت‌های ناموجود از vendor/metronic/
۷. جایگزینی محتوا: label، field name، data
۸. اتصال به API واقعی (جایگزینی mock data)
۹. اعمال RTL و تاریخ جلالی
۱۰. npx tsc --noEmit → پاک باشد
```

---

## ✅ چک‌لیست قبل از commit

- [ ] مسیر مرجع مترونیک در کامنت اول فایل: `// Source: vendor/metronic/...`
- [ ] هیچ المانی از قالب مترونیک حذف نشده (بلااستفاده‌ها `{/* TODO */}`)
- [ ] import‌ها از `@/components/ui/` — نه inline style/class
- [ ] تمام تاریخ‌ها: `toJalali` / `toJalaliDateTime`
- [ ] RTL: کلاس‌های `start`/`end` به‌جای `left`/`right`
- [ ] Button: فقط variants مجاز (نه `success`/`warning`)
- [ ] `npx tsc --noEmit` بدون خطا
- [ ] `pnpm lint` بدون خطا

---

## 📦 Imports پرکاربرد

```tsx
// Layout
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'

// UI
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetBody, SheetFooter } from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog'
import { KeenIcon } from '@/components/keenicons'
import { toast } from 'sonner'

// تاریخ جلالی
import { toJalali, toJalaliDateTime } from '@atlas/persian-date'

// فرم
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
```

---

> برای جزئیات بیشتر هر کامپوننت، مثال کامل، hooks، layout, menu config و ... → `docs/core/TEMPLATE.md`
