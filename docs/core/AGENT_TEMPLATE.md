# AGENT_TEMPLATE.md — قوانین سریع Metronic برای Agent
> خلاصه‌ی `docs/core/TEMPLATE.md` (1765 خط) | مرجع کامل: `docs/core/TEMPLATE.md`

---

## ⛔ قوانین سخت — نقض‌ناپذیر

> **وضعیت (۲۰۲۶-۰۷-۱۰):** پلن یکپارچه‌سازی UI کامل اجرا شده — هر ۵ اپ الان **صفر fork لوکال** از `@atlas/ui` دارند. یعنی قانون ۰ دیگر شرطی نیست: هیچ‌وقت `apps/<app>/components/ui/*.tsx` یا `apps/<app>/components/common/*.tsx` نساز، چون معادلش **همیشه** باید در `@atlas/ui` باشه (یا باید اضافه‌ش کنی اونجا). جزئیات کامل و درس‌های این پروژه: [`UI_CONSOLIDATION_PLAN.md`](./history/migration/UI_CONSOLIDATION_PLAN.md).

| # | قانون | توضیح |
|---|-------|-------|
| 0 | **همه‌چیز مشترک از `@atlas/ui` — همیشه** | قبل از هر چیز در `packages/core/ui/components/{ui,common}` بگرد. اگر معادلش هست → از `@atlas/ui` ایمپورت کن، **هرگز کپی لوکال نساز**، حتی برای «تنظیم جزئی». اگر کامپوننت/hook عمومیه (بدون منطق تجاری مخصوص یک اپ) → مستقیم در `packages/core/ui` بسازش، نه در اپ. اگر بعد از ساختن یک فایل لوکال متوجه شدی که اپ دیگه‌ای هم دقیقاً همینو داره (نه فقط شبیه) → همون لحظه هر دو رو حذف کن و نسخه‌ی مشترک رو در core بساز؛ منتظر «نوبت» اون اپ نمون. |
| 1 | **کپی، نه بازنویسی** | هر صفحه باید از معادل مترونیک در `vendor/metronic/` کپی شود |
| 2 | **هیچ چیز حذف نشود** | المان‌های بلااستفاده را با `{/* TODO */}` کامنت کن، حذف نکن |
| 3 | **ساختار فولدر مثل مترونیک** | فایل‌های کمکی (types, hooks, forms) کنار صفحه قرار بگیرند |
| 4 | **dependency‌ها کپی شوند** | کامپوننت ناموجود را از `vendor/metronic/.../components/` کپی کن |
| 5 | **import فقط از `@atlas/ui`** (نه `@/components/ui/`، نه inline class/`style={{}}`) | استثنا: کامپوننت واقعاً مختص یک اپ و بدون معادل در core |
| 6 | **رنگ از design token** | `text-foreground`, `bg-card`, `border-border` — نه رنگ هاردکد |
| 7 | **تاریخ همیشه جلالی** | `import { toJalali, toJalaliDateTime } from '@atlas/persian-date'` |
| 8 | **RTL: start/end** | `ps-4` نه `pl-4`، `me-2` نه `mr-2` |
| 9 | **مسیر مرجع در کامنت** | اول هر فایل کپی‌شده: `// Source: vendor/metronic/...` |
| 10 | **typecheck پاک** | `cd apps/etebar && npx tsc --noEmit` باید بدون خطا باشد |
| 11 | **معیار هر اختلاف: خود Metronic upstream** | وقتی نسخه‌ی لوکال یک اپ با `@atlas/ui` فرق داره، **هرگز فرض نکن اپ درسته** (حتی اگه چند اپ روی همون نسخه توافق داشته باشن — توافق چند اپ اثبات درستی نیست، همه ممکنه از یک منبع اشتباه کپی شده باشن). `vendor/metronic/metronic-tailwind-react-{starter-kit,concepts,demos}` رو مستقیم چک کن و اونو معیار بگیر. |
| 12 | **RTL سراسریه، نه per-component** | جهت‌گیری راست‌به‌چپ فقط یک‌بار در `<html dir="rtl">` (در `app/layout.tsx`) تنظیم می‌شه. هرگز `dir="rtl"` رو داخل یک کامپوننت `@atlas/ui` هاردکد نکن. |
| 13 | **رشته‌های داخل `packages/core/ui` باید انگلیسی Metronic بمونن** | متن‌های hardcoded داخل کامپوننت‌های مشترک را با `useTranslation()` از `react-i18next` بپیچ، با `defaultValue` انگلیسیِ اصلی Metronic (نه فارسی). ترجمه‌ی فارسی رو به `apps/<app>/i18n/messages/fa.json` زیر namespace مشترک `atlasUi` اضافه کن، نه داخل خود کامپوننت. دلیل: اگه فارسی رو در فایل مشترک هاردکد کنیم، merge با نسخه‌های بعدی Metronic سخت می‌شه. |
| 14 | **وابستگی‌های app-specific را generic کن، نه duplicate** | اگه یک کامپوننت مشترک به یک مقدار/تنظیم متفاوت در هر اپ نیاز داره (مثل `SettingsProvider`)، بخشِ متغیر رو به‌صورت prop/generic بگیر و کامپوننت رو در `packages/core/ui` نگه دار — **کپی کامل فایل در هر اپ راه‌حل آخره، نه اول**. |

**قوانین ۱۱ تا ۱۴ همه از اشتباهاتی اومدن که واقعاً در این پروژه رخ دادن** — جزئیات کامل با مثال واقعی در [`UI_CONSOLIDATION_PLAN.md`](./history/migration/UI_CONSOLIDATION_PLAN.md).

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
import { DataGrid } from '@atlas/ui'
// مرجع: vendor/metronic/.../components/ui/data-grid.tsx
// الزامی: columns, data, pagination, onFetchData
// پشتیبانی: loading, rowSelect, toolbar slot
```

### Container + Toolbar (الگوی هر صفحه)
```tsx
import { Container, Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'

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

> `Container` عرضش (`fixed`/`fluid`) رو از `useSettings()` می‌خونه (`@atlas/ui`، generic روی `initialSettings`). هر اپ باید در root layout خودش `<SettingsProvider initialSettings={APP_SETTINGS}>` رو mount کرده باشه — `APP_SETTINGS` از `apps/<app>/config/settings.config.ts` میاد (اگه نداره، از یک اپ دیگه کپی کن و مقادیر layout رو مطابق دموی خودت تنظیم کن).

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
- [ ] import‌های کامپوننت پایه از `@atlas/ui` هستند — نه `@/components/ui/...`/`@/components/common/...` لوکال، نه inline style/class
- [ ] اگه کامپوننت/hook جدیدی به `packages/core/ui` اضافه کردی: هیچ رشته‌ی فارسی هاردکد داخلش نیست (از `useTranslation()` + `defaultValue` انگلیسی استفاده شده) و `dir="rtl"` هاردکد نشده
- [ ] اگه یک اختلاف بین اپ و `@atlas/ui` پیدا کردی، قبل از تصمیم، خود `vendor/metronic/` رو چک کردی (نه صرفاً مقایسه‌ی اپ‌ها با هم)
- [ ] تمام تاریخ‌ها: `toJalali` / `toJalaliDateTime`
- [ ] RTL: کلاس‌های `start`/`end` به‌جای `left`/`right`
- [ ] Button: فقط variants مجاز (نه `success`/`warning`)
- [ ] `npx tsc --noEmit` بدون خطا
- [ ] `pnpm lint` بدون خطا

---

## 📦 Imports پرکاربرد

```tsx
// همه‌ی این‌ها از یک منبع میان — @atlas/ui (یک import واحد رو ترجیح بده، اینجا برای وضوح جدا نوشته شده)
import {
  Container, Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions,
  Button, Badge, Card, CardContent, CardHeader, CardTitle,
  DataGrid, DataGridTable, DataGridPagination, DataGridColumnHeader,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter,
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetBody, SheetFooter,
  Tabs, TabsList, TabsTrigger, TabsContent,
  Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
  KeenIcon, SettingsProvider, useSettings,
} from '@atlas/ui'
import { toast } from 'sonner'

// تاریخ جلالی
import { toJalali, toJalaliDateTime } from '@atlas/persian-date'

// فرم
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
```

> **استثنا:** `aatilis-panel` به‌جای `KeenIcon` سبکِ `@atlas/ui`، فونت کامل Keenicons مختص خودش رو داره (`@/components/keenicons`) — این مرکزی نشده، عمداً محلی مونده.

---

> برای جزئیات بیشتر هر کامپوننت، مثال کامل، hooks، layout, menu config و ... → `docs/core/TEMPLATE.md`
