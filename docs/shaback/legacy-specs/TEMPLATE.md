# TEMPLATE.md — راهنمای پیاده‌سازی قالب Metronic در پروژه Shaback
> نسخه Metronic: **9.3.4** | Next.js App Router | Tailwind CSS 4
> مرجع اصلی: `vendor/metronic/`

---

## ⚠️ قوانین اجباری

**برای قوانین کامل پیاده‌سازی Metronic، به [`../../AGENTS.md`](../../AGENTS.md) مراجعه کنید.**

خلاصه قوانین:
1. **همیشه از صفحات موجود Metronic کپی کنید** — هرگز از صفر ننویسید
2. **هیچ چیز را حذف نکنید** — اگر استفاده نمی‌شود، کامنت کنید
3. **ساختار فولدر باید مثل Metronic باشد**
4. **تمام dependencies را بیاورید** — کامپوننت‌ها را کپی کنید، بازنویسی نکنید
5. **از design tokens استفاده کنید** — نه رنگ‌های هاردکد
6. **بعد از تکمیل، build را تست کنید**

---

│   │   ├── (auth)/                    ← صفحات لاگین، ثبت‌نام
│   │   ├── (protected)/               ← صفحات داشبورد
│   │   │   ├── account/               ← پروفایل، تنظیمات، اعضا
│   │   │   ├── network/               ← جدول و کارت کاربران
│   │   │   ├── public-profile/        ← صفحات پروفایل عمومی
│   │   │   ├── store-admin/           ← داشبورد فروشگاه (KPI، جدول)
│   │   │   ├── store-client/          ← سبد خرید، checkout
│   │   │   └── user-management/       ← مدیریت کاربران، نقش‌ها، لاگ
│   │   └── components/layouts/demo1/  ← Layout اصلی (sidebar + header)
│   └── components/
│       ├── ui/                        ← کامپوننت‌های پایه
│       └── common/                    ← container, toolbar
│
├── metronic-tailwind-react-concepts/  ← صفحات کانسپت (CRM، Inventory، Mail)
│   └── app/
│       ├── crm/
│       ├── store-inventory/
│       ├── mail/
│       └── calendar/
│
├── metronic-tailwind-react-starter-kit/  ← Starter Kit با layout‌های مختلف
├── metronic-tailwind-html-demos/         ← نسخه HTML (مرجع بصری)
│   └── dist/html/demo1/
└── metronic-tailwind-html-starter-kit/
```

---

## نگاشت صفحات مترونیک ↔ Shaback

| نوع صفحه | مترونیک (مرجع) | Shaback |
|----------|---------------|---------|
| لیست کاربران با جستجو و فیلتر | `user-management/users/` | `admin/users/` |
| مدیریت نقش‌ها | `user-management/roles/` | `admin/roles/` |
| لاگ فعالیت | `user-management/logs/` | `admin/` |
| لیست با data-grid | `network/user-table/saas-users/` | `admin/subscriptions/`, `admin/payments/` |
| داشبورد KPI | `store-admin/dashboard/` | `dashboard/` |
| پروفایل کاربر | `account/home/user-profile/` | `account/home/` |
| تنظیمات امنیت | `account/security/` | `account/security/` |
| اعلان‌ها | `account/notifications/` | `account/notifications/` |
| اشتراک و پلن | `account/billing/` | `account/billing/` |
| فرم ایجاد (Sheet) | `store-inventory/create-product/` | هر فرم ایجاد |
| پروفایل عمومی | `public-profile/profiles/default/` | `public-profile/` |
| اتصال کانال‌ها | `account/connections/` | `channels/` |
| خوش‌آمدگویی | `auth/welcome-message/` | `welcome/` |

---

## ساختار Layout — Demo1 (مورد استفاده در Shaback)

```
app/components/layouts/main/          ← layout اصلی
├── layout.tsx
└── components/
    ├── sidebar.tsx
    ├── sidebar-header.tsx
    ├── sidebar-menu.tsx               ← AccordionMenu + config/menu.config.tsx
    ├── header.tsx
    ├── mega-menu.tsx
    ├── mega-menu-mobile.tsx
    ├── breadcrumb.tsx
    ├── toolbar.tsx
    ├── content.tsx
    └── footer.tsx
```

**Source:** `vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo1/`

**Body classes:**
```tsx
document.body.classList.add('demo1', 'sidebar-fixed', 'header-fixed')
document.body.classList.add('layout-initialized') // بعد از initialize
document.body.classList.add('sidebar-collapse')   // هنگام collapse
```

---

## Menu Config — ساختار فایل منو

```tsx
// frontend/config/menu.config.tsx — فایل تنظیمات منو
// Source: vendor/metronic/metronic-tailwind-react-demos/config/menu.config.tsx

export interface MenuItem {
  title?: string
  path?: string
  icon?: string         // نام KeenIcon
  badge?: string
  heading?: string      // عنوان گروه (separator بصری)
  separator?: boolean
  children?: MenuItem[]
  requiresPermission?: string  // permission لازم برای نمایش (اضافه‌شده در Shaback)
  requiresAdmin?: boolean      // فقط برای ادمین (اضافه‌شده در Shaback)
  disabled?: boolean
}
```

---

## الگوی صفحه لیستی (List Page)

**مرجع:** `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/`

```
users/
├── page.tsx              ← فقط layout: Container + Toolbar + <UserList />
├── components/
│   ├── user-list.tsx     ← DataGrid با search + filter + pagination
│   └── user-add-dialog.tsx
├── constants/
│   └── status.tsx        ← badge رنگ‌ها بر اساس وضعیت
└── forms/
    └── schema.ts         ← zod schema
```

**الگوی `page.tsx`:**
```tsx
export default function Page() {
  return (
    <>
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
        <ComponentName />
      </Container>
    </>
  )
}
```

---

## الگوی صفحه جزئیات با تب (Detail + Tabs)

**مرجع:** `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/`

```
[id]/
├── layout.tsx     ← Toolbar + UserHero + Tabs navigation
├── page.tsx       ← محتوای تب پیش‌فرض
└── components/
    ├── user-hero.tsx
    └── user-context.tsx   ← React context برای share داده بین تب‌ها
```

---

## الگوی فرم ایجاد/ویرایش

- فرم‌های ایجاد در `<Sheet>` (drawer از کنار) یا `<Dialog>` (modal) پیاده می‌شوند.
- Schema validation در فایل جداگانه `forms/schema.ts`.
- **مرجع Sheet:** `vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/components/product-form-sheet.tsx`

---

## Container و Toolbar

```tsx
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/layouts/main/components/toolbar'
// Container: width='fixed' (max-w-[1320px]) | 'fluid'
```

---

## کامپوننت‌های پایه (UI)

همه از `@/components/ui/` ایمپورت شوند.
**کپی از:** `vendor/metronic/metronic-tailwind-react-demos/components/ui/`

### Button
```tsx
// variants: primary | mono | destructive | secondary | outline | dashed | ghost | dim | foreground | inverse
// ⚠️ success و warning وجود ندارد — از secondary یا outline استفاده کن
// size: lg | md | sm | icon
<Button variant="primary">ایجاد</Button>
<Button variant="outline">لغو</Button>
<Button variant="destructive">حذف</Button>
```

### Badge
```tsx
// variants: primary | secondary | success | warning | info | destructive | outline | gray | dark
// appearance: default | light | outline | ghost
// size: lg | md | sm | xs
<Badge variant="success" appearance="light">فعال</Badge>
<Badge variant="warning" appearance="light">در انتظار</Badge>
<Badge variant="destructive" appearance="light">غیرفعال</Badge>
```

### DataGrid
```tsx
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
// مرجع: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
```

### Card
```tsx
import { Card, CardHeader, CardContent, CardFooter, CardTable } from '@/components/ui/card'
// CardTable: برای جداول بدون padding
// CardFooter: خط جداکننده بالا + pagination
```

### Tabs
```tsx
// variant: default | line | pill | button
// line — پرکاربردترین برای header صفحات
<Tabs defaultValue="all">
  <TabsList variant="line">
    <TabsTrigger value="all">همه</TabsTrigger>
    <TabsTrigger value="active">فعال</TabsTrigger>
  </TabsList>
</Tabs>
```

### Sheet (Drawer)
```tsx
// در RTL:
// side="right" → sidebar موبایل از ابتدا (start/راست)
// side="left"  → drawer فرم از انتها (end/چپ)
<Sheet>
  <SheetContent side="left" className="p-0 gap-0 sm:w-[500px] sm:max-w-none">
    <SheetHeader className="p-5 border-b border-border"><SheetTitle>عنوان</SheetTitle></SheetHeader>
    <SheetBody className="p-5">{/* محتوا */}</SheetBody>
    <SheetFooter className="p-5 border-t border-border">
      <SheetClose asChild><Button variant="outline">بستن</Button></SheetClose>
      <Button>ذخیره</Button>
    </SheetFooter>
  </SheetContent>
</Sheet>
```

### Dialog
```tsx
<Dialog>
  <DialogContent className="max-w-lg">
    <DialogHeader><DialogTitle>عنوان</DialogTitle></DialogHeader>
    <DialogBody className="py-4">{/* محتوا */}</DialogBody>
    <DialogFooter>
      <DialogClose asChild><Button variant="outline">انصراف</Button></DialogClose>
      <Button>تأیید</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

### AlertDialog (تأیید / حذف)
```tsx
<AlertDialog>
  <AlertDialogTrigger asChild><Button variant="destructive" size="sm">حذف</Button></AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>آیا مطمئن هستید؟</AlertDialogTitle>
      <AlertDialogDescription>این عملیات قابل بازگشت نیست.</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>انصراف</AlertDialogCancel>
      <AlertDialogAction onClick={handleDelete}>حذف</AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

### Form (react-hook-form)
```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/form.tsx
const form = useForm<Schema>({ resolver: zodResolver(schema) })
// ⚠️ هرگز union type به zodResolver پاس نده — schema create/edit جداگانه تعریف کن
```

### KeenIcons
```tsx
import { KeenIcon } from '@/components/keenicons'
// لیست کامل: vendor/metronic/metronic-tailwind-react-demos/components/keenicons/
<KeenIcon icon="user" className="size-4" />
```

### DropdownMenu
```tsx
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="ghost" size="sm"><KeenIcon icon="dots-vertical" /></Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuItem onClick={handleEdit}>ویرایش</DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem className="text-destructive" onClick={handleDelete}>حذف</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

---

## Toast

پروژه از `react-hot-toast` استفاده می‌کند (نه sonner):

```tsx
import toast from 'react-hot-toast'

toast.success('عملیات با موفقیت انجام شد')
toast.error('خطا در انجام عملیات')
```

---

## تاریخ جلالی

پروژه از `react-date-object` استفاده می‌کند:

```tsx
import DateObject from 'react-date-object'
import persian from 'react-date-object/calendars/persian'
import persian_fa from 'react-date-object/locales/persian_fa'

const d = new DateObject({ date: new Date(), calendar: persian, locale: persian_fa })
const formatted = d.format('YYYY/MM/DD HH:mm')
```

برای date picker از کامپوننت پروژه استفاده کن:
```tsx
import { JalaliDatePicker } from '@/components/common/jalali-date-picker'
```

---

## قوانین RTL

- از `start`/`end` به جای `left`/`right` استفاده کن: `ps-4` نه `pl-4`، `me-2` نه `mr-2`
- در breadcrumb از `ChevronLeft` (نه `ChevronRight`) برای جداکننده
- در Sheet موبایل sidebar: `side="right"` | در Sheet فرم: `side="left"`
- هرگز از `toLocaleDateString('fa-IR')` استفاده نکن — از `react-date-object` استفاده کن

---

## AccordionMenu (منوی Sidebar)

```tsx
import { AccordionMenu, AccordionMenuGroup, AccordionMenuItem,
  AccordionMenuLabel, AccordionMenuSub, AccordionMenuSubContent,
  AccordionMenuSubTrigger, AccordionMenuIndicator } from '@/components/ui/accordion-menu'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/accordion-menu.tsx
// پیاده‌سازی: frontend/app/components/layouts/main/components/sidebar-menu.tsx
```

---

## Auth Layouts

```
app/(auth)/layouts/
├── branded.tsx   ← دو‌ستونی: فرم + تصویر (استفاده‌شده در Shaback)
└── classic.tsx   ← فرم وسط صفحه روی پس‌زمینه
```

**Source:** `vendor/metronic/metronic-tailwind-react-demos/app/(auth)/layouts/`

در RTL: تصویر سمت چپ، فرم سمت راست — `order-2 lg:order-1` را بررسی کن.

---

## Loading States

```tsx
import { ScreenLoader } from '@/components/common/screen-loader'
// full screen — قبل از initialize layout
{!isLayoutInitialized && <ScreenLoader />}

import { ContentLoader } from '@/components/common/content-loader'
// داخل صفحه
{isLoading ? <ContentLoader className="h-64" /> : <DataTable />}
```

---

## Empty State

```tsx
// داخل Card
<div className="py-12 text-center text-sm text-muted-foreground">
  هنوز موردی ثبت نشده است.
</div>
// مرجع: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/empty/
```

---

## صفحات خطا

```tsx
// not-found.tsx
<div className="flex flex-col items-center justify-center min-h-screen gap-6 text-center p-8">
  <div className="text-8xl font-bold text-muted-foreground/30">404</div>
  <h1 className="text-2xl font-semibold text-mono">صفحه پیدا نشد</h1>
  <Button asChild><Link href="/">بازگشت به داشبورد</Link></Button>
</div>
// بصری مرجع: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/authentication/error-404.html
```

---

## Partials — کامپوننت‌های آماده

```
components/partials/
├── dialogs/
│   ├── welcome-message-dialog.tsx
│   └── account-deactivated-dialog.tsx
└── topbar/
    ├── notifications-sheet.tsx
    └── chat-sheet.tsx
```

**Source:** `vendor/metronic/metronic-tailwind-react-demos/app/components/partials/`

---

## Avatar / AvatarGroup

```tsx
import { Avatar, AvatarImage, AvatarFallback, AvatarStatus } from '@/components/ui/avatar'
// AvatarStatus variants: online | offline | busy | away
<Avatar>
  <AvatarImage src="/media/avatars/300-1.png" />
  <AvatarFallback>ن ک</AvatarFallback>
  <AvatarStatus variant="online" />
</Avatar>
```

---

## Skeleton / Progress

```tsx
<Skeleton className="h-4 w-48" />
<Progress value={65} className="h-1.5" />
```

---

## File Upload

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-file-upload.ts
import { useFileUpload } from '@/hooks/use-file-upload'
// کامپوننت پروژه برای آپلود تصویر:
import { ImageInput } from '@/components/image-input'
```

---

## فرآیند پیاده‌سازی صفحه جدید — گام به گام

```
۱. تعیین نوع صفحه (لیست / جزئیات / فرم / داشبورد)

۲. پیدا کردن معادل در vendor/metronic/:
   - اول در metronic-tailwind-react-demos/ بگرد
   - اگر نبود در metronic-tailwind-react-concepts/ بگرد
   - اگر نبود در metronic-tailwind-html-demos/dist/html/demo1/ به عنوان مرجع بصری

۳. مطالعه ساختار فولدر صفحه مترونیک

۴. ایجاد ساختار فولدر مشابه در پروژه

۵. کپی page.tsx از مترونیک → تغییر import path به @/

۶. کپی کامپوننت‌های مورد نیاز که در پروژه نیستند

۷. جایگزینی محتوا (label، data، field name) با محتوای پروژه

۸. اتصال به API واقعی (جایگزینی mock data)

۹. اعمال RTL و تاریخ جلالی

۱۰. typecheck: docker compose exec -T frontend npx tsc --noEmit
```

---

## چک‌لیست قبل از commit

- [ ] صفحه از یک مرجع مترونیک کپی شده (مسیر مرجع در کامنت اول فایل)
- [ ] هیچ المانی از قالب مترونیک حذف نشده
- [ ] import‌ها از `@/components/ui/` هستند
- [ ] تاریخ‌ها جلالی هستند (`react-date-object`)
- [ ] RTL: از `start`/`end` استفاده شده
- [ ] `npx tsc --noEmit` بدون خطا

---

