# TEMPLATE.md — راهنمای پیاده‌سازی قالب Metronic در پروژه
> نسخه Metronic: **9.3.4** | Next.js App Router | Tailwind CSS
> مرجع اصلی: `vendor/metronic/`

---

## ⚠️ قوانین اجباری — قبل از هر چیز بخوانید

> ⛔ **قانون ۰ (اولویت بر همه‌ی قوانین زیر):** پلن یکپارچه‌سازی UI کامل شده — هر ۵ اپ الان **صفر fork لوکال** از `@atlas/ui` دارند. قبل از کپی هر کامپوننت از `vendor/metronic/`، اول `packages/core/ui/components` را چک کن — اگر معادلش آنجا هست از `@atlas/ui` ایمپورت کن، **هرگز کپی لوکال نساز**، حتی برای «فقط یک تنظیم کوچیک». اگر کامپوننت/hook عمومیه (بدون منطق تجاری مخصوص یک اپ)، مستقیم در `packages/core/ui` بسازش. اگر یک فایل رو در دو اپ (نه فقط core) پیدا کردی، همون لحظه centralize کن، منتظر نوبت اون اپ نمون. جزئیات و درس‌های واقعی این پروژه: [`AGENT_TEMPLATE.md`](./AGENT_TEMPLATE.md) (قوانین ۱۱ تا ۱۴) و [`UI_CONSOLIDATION_PLAN.md`](./history/migration/UI_CONSOLIDATION_PLAN.md).
>
> **چهار زیرقانونِ کشف‌شده حین اجرای این پلن** (شرح کامل با مثال واقعی در `UI_CONSOLIDATION_PLAN.md`):
> 1. **معیار هر اختلاف، خود Metronic upstream است** (`vendor/metronic/metronic-tailwind-react-{starter-kit,concepts,demos}`) — نه اینکه چند اپ روی یک نسخه توافق دارن (توافق چند اپ اثبات درستی نیست).
> 2. **RTL سراسریه** (`<html dir="rtl">` در `app/layout.tsx`) — هرگز `dir="rtl"` را داخل یک کامپوننت `@atlas/ui` هاردکد نکن.
> 3. **رشته‌های داخل `packages/core/ui` باید انگلیسیِ اصلی Metronic بمونن** — با `useTranslation()` (`react-i18next`) + `defaultValue` انگلیسی بپیچشون؛ ترجمه‌ی فارسی رو در `apps/<app>/i18n/messages/fa.json` زیر namespace `atlasUi` اضافه کن، نه داخل خود کامپوننت.
> 4. **بخش متغیر رو generic کن، نه duplicate** — اگه یک کامپوننت مشترک به تنظیم/مقدار متفاوت در هر اپ نیاز داره (مثل `SettingsProvider`)، prop/generic بگیر، نه کپی کامل فایل در هر اپ.

### قانون ۱: هر صفحه جدید باید از یک صفحه موجود مترونیک کپی شود
- قبل از ایجاد هر صفحه، ابتدا در `vendor/metronic/` معادل آن را پیدا کن.
- صفحه را **کلمه به کلمه** کپی کن، سپس فقط محتوا (text، data، label) را با محتوای پروژه جایگزین کن.
- **هیچ‌گاه** صفحه را از صفر ننویس مگر اینکه هیچ معادلی در مترونیک وجود نداشته باشد.

### قانون ۲: هیچ چیزی از قالب حذف نشود
- تمام المان‌های موجود در صفحه مترونیک باید در صفحه نهایی باشند.
- موقعیت دکمه‌ها، فیلترها، badge‌ها، رنگ‌ها، icon‌ها، spacing و همه جزئیات بصری **عیناً** کپی شوند.
- اگر یک بخش از صفحه مترونیک در پروژه فعلاً استفاده نمی‌شود، آن را با `{/* TODO */}` کامنت کن، **حذف نکن**.

### قانون ۳: ساختار فولدر دقیقاً مثل مترونیک باشد
- اگر یک کامپوننت در مترونیک در `components/` است، در پروژه هم در `components/` باشد.
- اگر یک صفحه در مترونیک در `app/(protected)/user-management/users/` است، در etebar در `app/dashboard/users/` باشد (با در نظر گرفتن تفاوت route group).
- فایل‌های کمکی (types, constants, hooks, forms) در همان فولدر کنار صفحه قرار بگیرند، نه جای دیگر.

### قانون ۴: dependency‌های مورد نیاز را بیاور
- اگر یک صفحه مترونیک به کامپوننت خاصی نیاز دارد که در پروژه نیست، آن کامپوننت را از `vendor/metronic/metronic-tailwind-react-demos/components/` کپی کن.
- هرگز کامپوننت مترونیک را بازنویسی نکن — **کپی** کن.

### قانون ۵: سازگاری با نسخه‌های آینده مترونیک
- از کلاس‌های Tailwind مستقیم استفاده نکن جایی که مترونیک از کامپوننت استفاده کرده.
- Import‌ها را از `@atlas/ui` بگیر (نه `@/components/ui/...` لوکال، نه inline class).
- هیچ style سفارشی (`style={{}}`) اضافه نکن مگر ضرورت کامل داشته باشد.
- از token‌های طراحی مترونیک (`text-foreground`, `bg-card`, `border-border`, ...) استفاده کن نه رنگ‌های هاردکد.

---

## ساختار فولدرهای مترونیک موجود

```
vendor/metronic/
├── metronic-tailwind-react-demos/     ← مرجع اصلی (Next.js demos کامل)
│   ├── app/
│   │   ├── (auth)/                    ← صفحات لاگین، ثبت‌نام
│   │   ├── (protected)/               ← صفحات داشبورد (نیاز به احراز هویت)
│   │   │   ├── account/               ← پروفایل، تنظیمات، اعضا
│   │   │   ├── network/               ← جدول و کارت کاربران
│   │   │   ├── public-profile/        ← صفحات پروفایل عمومی
│   │   │   ├── store-admin/           ← داشبورد فروشگاه (KPI، جدول)
│   │   │   ├── store-client/          ← سبد خرید، checkout
│   │   │   └── user-management/       ← مدیریت کاربران، نقش‌ها، لاگ
│   │   └── components/
│   │       ├── layouts/demo1/         ← Layout اصلی (sidebar + header)
│   │       └── partials/              ← toolbar, navbar, user-hero, ...
│   └── components/
│       ├── ui/                        ← کامپوننت‌های پایه
│       └── common/                    ← container, toolbar
│
├── metronic-tailwind-react-concepts/  ← صفحات کانسپت (CRM، Inventory، Mail)
│   └── app/
│       ├── crm/                       ← داشبورد CRM، contacts، companies
│       ├── store-inventory/           ← محصول، سفارش، موجودی
│       ├── mail/                      ← inbox، sent، draft
│       └── calendar/                  ← تقویم
│
├── metronic-tailwind-react-starter-kit/  ← Starter Kit با layout‌های مختلف
│   └── app/(layouts)/layout-1 … 37   ← ۳۷ نوع layout آماده
│
├── metronic-tailwind-html-demos/      ← نسخه HTML (مرجع بصری)
│   └── dist/html/demo1/               ← account, dashboards, user-table, ...
│
└── metronic-tailwind-html-starter-kit/ ← Starter Kit HTML
    └── dist/html/layout-1 … 17
```

---

## نگاشت صفحات مترونیک ↔ etebar

| نوع صفحه | مترونیک (مرجع) | etebar |
|----------|---------------|--------|
| لیست کاربران با جستجو و فیلتر | `user-management/users/` | `dashboard/users/` |
| جزئیات کاربر + تب‌ها | `user-management/users/[id]/` | `dashboard/personnel/[id]/` |
| پروفایل عمومی پرسنل | `public-profile/profiles/default/` | `dashboard/personnel/[id]/` |
| ویرایش پروفایل | `account/home/user-profile/` | `dashboard/personnel/[id]/edit/` |
| پروفایل شرکت/فروشگاه | `account/home/company-profile/` | `dashboard/suppliers/[id]/` |
| لیست با data-grid | `network/user-table/saas-users/` | `dashboard/credits/`, `dashboard/installments/` |
| داشبورد KPI | `store-admin/dashboard/` | `dashboard/` |
| فرم ایجاد (Sheet) | `store-inventory/create-product/` | هر فرم ایجاد |
| لیست سفارش/قرارداد | `store-inventory/order-list/` | `dashboard/contracts/` |
| لاگ فعالیت | `user-management/logs/` | `dashboard/logs/` |
| اعلان‌ها | `account/notifications/` | `dashboard/notifications/` |
| تنظیمات سیستم | `user-management/settings/` | `dashboard/settings/` |
| import فایل | `account/members/import-members/` | `dashboard/supplier-import/` |
| گزارش مالی | `store-admin/dashboard/` + `account/activity/` | `dashboard/reports/financial/` |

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
│   └── status.tsx        ← تعریف badge رنگ‌ها بر اساس وضعیت
└── forms/
    └── user-add-schema.ts ← zod schema
```

**الگوی `page.tsx`:**
```tsx
export default async function Page() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>عنوان صفحه</ToolbarTitle>
            <Breadcrumb>...</Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline">...</Button>
            <Button variant="primary">...</Button>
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
├── logs/
│   └── page.tsx   ← محتوای تب دوم
└── components/
    ├── user-hero.tsx
    ├── user-profile.tsx
    └── user-context.tsx   ← React context برای share داده بین تب‌ها
```

---

## الگوی صفحه پروفایل عمومی

**مرجع:** `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/`

```
[id]/
├── page.tsx           ← UserHero + Navbar + grid (1/3 sidebar + 2/3 content)
├── content.tsx        ← grid content
└── components/
    ├── about-card.tsx
    └── work-card.tsx
```

---

## الگوی صفحه پروفایل شرکت

**مرجع:** `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/company-profile/`

```
[id]/
├── page.tsx
├── content.tsx
└── components/
    ├── general-info.tsx
    ├── members.tsx
    └── account-settings.tsx
```

---

## الگوی فرم ایجاد/ویرایش (Sheet)

**مرجع:** `vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/components/product-form-sheet.tsx`

- فرم‌های ایجاد در `<Sheet>` (drawer از کنار) یا `<Dialog>` (modal) پیاده می‌شوند
- Schema validation در فایل جداگانه `forms/schema.ts`
- اگر فرم چند مرحله‌ای است، از `<Stepper>` استفاده شود

---

## الگوی صفحه import فایل

**مرجع:** `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/import-members/`

```
supplier-import/
├── page.tsx
└── components/
    ├── import-form.tsx    ← drag-and-drop + preview
    └── import-history.tsx ← جدول import‌های قبلی
```

---

## کامپوننت‌های پایه (UI Components)

همه کامپوننت‌ها از `@atlas/ui` ایمپورت شوند. کپی از:
`vendor/metronic/metronic-tailwind-react-demos/components/ui/`

### Button
```tsx
import { Button } from '@atlas/ui'

// variants: primary | mono | destructive | secondary | outline | dashed | ghost | dim | foreground | inverse
// size: lg | md | sm | icon
// mode: default | input | icon

<Button variant="primary">ایجاد</Button>
<Button variant="outline">لغو</Button>
<Button variant="destructive">حذف</Button>
<Button variant="ghost" mode="icon"><SearchIcon /></Button>
```

⚠️ **`success` و `warning` به عنوان Button variant وجود ندارد** — به جای آن‌ها از `secondary` یا `outline` استفاده کن.

### Badge
```tsx
import { Badge } from '@atlas/ui'

// variants: primary | secondary | success | warning | info | destructive | outline | gray | dark
// appearance: default | light | outline | ghost | stroke

<Badge variant="success" appearance="light">فعال</Badge>
<Badge variant="warning" appearance="light">در انتظار</Badge>
<Badge variant="destructive" appearance="light">رد شده</Badge>
```

### Card
```tsx
import { Card, CardHeader, CardContent, CardFooter, CardTable } from '@atlas/ui'

// variant: default | accent
// CardHeader: خط جداکننده پایین
// CardTable: برای جداول بدون padding
// CardFooter: خط جداکننده بالا + pagination

<Card>
  <CardHeader>
    <h3>عنوان</h3>
    <Button variant="outline" size="sm">عملیات</Button>
  </CardHeader>
  <CardTable>
    <ScrollArea>...</ScrollArea>
  </CardTable>
  <CardFooter>
    <DataGridPagination />
  </CardFooter>
</Card>
```

### DataGrid (جدول با pagination سمت سرور)
```tsx
import { DataGrid } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { DataGridPagination } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
```

**مرجع پیاده‌سازی:** `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx`

### Toolbar
```tsx
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'

<Toolbar>
  <ToolbarHeading>
    <ToolbarTitle>عنوان</ToolbarTitle>
    <p className="text-sm text-muted-foreground">توضیح</p>
  </ToolbarHeading>
  <ToolbarActions>
    <Button>دکمه</Button>
  </ToolbarActions>
</Toolbar>
```

### Container
```tsx
import { Container } from '@atlas/ui'

// width: fixed (max-w-[1320px]) | fluid
<Container>...</Container>
```

### Tabs
```tsx
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@atlas/ui'

// TabsList variant: default | line | pill
<Tabs defaultValue="tab1">
  <TabsList variant="line">
    <TabsTrigger value="tab1">تب اول</TabsTrigger>
    <TabsTrigger value="tab2">تب دوم</TabsTrigger>
  </TabsList>
  <TabsContent value="tab1">...</TabsContent>
</Tabs>
```

### Sheet (Drawer)
```tsx
import { Sheet, SheetContent, SheetHeader, SheetBody, SheetFooter } from '@atlas/ui'

// side: left | right | top | bottom
// در RTL: side="left" برای drawer از چپ (end)
<Sheet>
  <SheetTrigger asChild><Button>باز کن</Button></SheetTrigger>
  <SheetContent side="left">
    <SheetHeader>...</SheetHeader>
    <SheetBody>...</SheetBody>
    <SheetFooter>...</SheetFooter>
  </SheetContent>
</Sheet>
```

### Stepper (فرم چند مرحله‌ای)
```tsx
import { Stepper, StepperNav, StepperItem, StepperTrigger,
         StepperIndicator, StepperTitle, StepperContent, StepperSeparator } from '@atlas/ui'
```

**مرجع:** `apps/etebar/app/dashboard/credits/_components/credit-form.tsx`

### KeenIcons
```tsx
import { KeenIcon } from '@atlas/ui'
// لیست کامل: vendor/metronic/metronic-tailwind-react-demos/components/keenicons/
<KeenIcon icon="user" className="size-4" />
<KeenIcon icon="home-2" />
<KeenIcon icon="wallet" />
```

---

## Toast / Sonner

### راه‌اندازی (در layout.tsx)
```tsx
import { Toaster } from 'sonner'
// در layout root:
<Toaster position="top-center" richColors closeButton dir="rtl" />
```

### الگوی مترونیک (توصیه‌شده — با Alert)
مترونیک از `toast.custom()` + کامپوننت `<Alert>` استفاده می‌کند:
```tsx
import { toast } from 'sonner'
import { Alert, AlertIcon, AlertTitle } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

// موفقیت
toast.custom(
  () => (
    <Alert variant="mono" icon="success">
      <AlertIcon><KeenIcon icon="check-circle" className="size-5 text-success" /></AlertIcon>
      <AlertTitle>عملیات با موفقیت انجام شد</AlertTitle>
    </Alert>
  ),
  { position: 'top-center' }
)

// خطا
toast.custom(
  () => (
    <Alert variant="mono" icon="destructive">
      <AlertIcon><KeenIcon icon="cross-circle" className="size-5 text-destructive" /></AlertIcon>
      <AlertTitle>خطا در انجام عملیات</AlertTitle>
    </Alert>
  ),
  { position: 'top-center' }
)
```

> **نکته:** `react-icons` در پروژه نصب نیست — از `KeenIcon` استفاده کن نه `RiCheckboxCircleFill`.

### الگوی ساده (قابل قبول)
```tsx
import { toast } from 'sonner'
toast.success('عملیات با موفقیت انجام شد')
toast.error('خطا در انجام عملیات')
toast.warning('هشدار')
toast.info('اطلاعیه')
```

> **قانون:** الگوی مترونیک (`toast.custom` + `Alert`) برای صفحاتی که از Metronic کپی شده‌اند اجباری است. الگوی ساده فقط برای utility/helper های کوچک قابل قبول است.

---

## کامپوننت Alert (standalone)

```tsx
import { Alert, AlertIcon, AlertTitle, AlertDescription } from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/alert.tsx

// variants: secondary | primary | destructive | success | info | mono | warning
// icon prop (رنگ آیکون): "success" | "destructive" | "info" | "warning"
// appearance: solid | outline | light | stroke

<Alert variant="success" icon="success" appearance="light">
  <AlertIcon><KeenIcon icon="check-circle" className="size-5" /></AlertIcon>
  <AlertTitle>عنوان پیام</AlertTitle>
  <AlertDescription>توضیحات بیشتر</AlertDescription>
</Alert>
```

---

## AlertDialog (دیالوگ تأیید / حذف)

```tsx
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent,
  AlertDialogHeader, AlertDialogTitle, AlertDialogDescription,
  AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/alert-dialog.tsx

<AlertDialog>
  <AlertDialogTrigger asChild>
    <Button variant="destructive" size="sm">حذف</Button>
  </AlertDialogTrigger>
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

---

## Form (react-hook-form wrapper)

```tsx
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@atlas/ui'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/form.tsx

const form = useForm<CreateSchema>({ resolver: zodResolver(createSchema) })

<Form {...form}>
  <form onSubmit={form.handleSubmit(onSubmit)}>
    <FormField control={form.control} name="title" render={({ field }) => (
      <FormItem>
        <FormLabel>عنوان</FormLabel>
        <FormControl>
          <Input placeholder="عنوان را وارد کنید" {...field} />
        </FormControl>
        <FormMessage />
      </FormItem>
    )} />
  </form>
</Form>
```

> **قانون:** هنگام داشتن schema جداگانه create/edit، نوع `useForm<CreateValues>` با resolver مربوطه تعریف کن. هرگز union type به `zodResolver` پاس نده.

---

## Input / Select / Textarea

```tsx
import { Input } from '@atlas/ui'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@atlas/ui'
import { Textarea } from '@atlas/ui'

// Input — sizes: lg | md (default) | sm
<Input size="md" placeholder="متن" />

// Select — sizes: lg | md | sm
<Select>
  <SelectTrigger size="md"><SelectValue placeholder="انتخاب کنید" /></SelectTrigger>
  <SelectContent>
    <SelectItem value="a">گزینه الف</SelectItem>
  </SelectContent>
</Select>

// Textarea
<Textarea rows={4} placeholder="توضیحات" />
```

---

## Dialog

```tsx
import {
  Dialog, DialogTrigger, DialogContent,
  DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose,
} from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/dialog.tsx
// variants: default | fullscreen

<Dialog>
  <DialogTrigger asChild><Button>باز کردن</Button></DialogTrigger>
  <DialogContent className="max-w-lg">
    <DialogHeader>
      <DialogTitle>عنوان دیالوگ</DialogTitle>
      <DialogDescription>توضیحات</DialogDescription>
    </DialogHeader>
    {/* محتوا */}
    <DialogFooter>
      <DialogClose asChild><Button variant="outline">بستن</Button></DialogClose>
      <Button>تأیید</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

---

## Tooltip

```tsx
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/tooltip.tsx
// variants: light | dark (پیش‌فرض dark)

<TooltipProvider>
  <Tooltip>
    <TooltipTrigger asChild>
      <Button variant="ghost" size="sm"><KeenIcon icon="information" /></Button>
    </TooltipTrigger>
    <TooltipContent side="top">توضیح کوتاه</TooltipContent>
  </Tooltip>
</TooltipProvider>
```

---

## DropdownMenu

```tsx
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel,
} from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/dropdown-menu.tsx

<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="ghost" size="sm"><KeenIcon icon="dots-vertical" /></Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end" side="bottom">
    <DropdownMenuLabel>عملیات</DropdownMenuLabel>
    <DropdownMenuSeparator />
    <DropdownMenuItem onClick={handleEdit}>ویرایش</DropdownMenuItem>
    <DropdownMenuItem className="text-destructive" onClick={handleDelete}>حذف</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

---

## کامپوننت‌های Layout

### Breadcrumb
```tsx
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink,
         BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@atlas/ui'
```

### Navbar (زیرصفحه با تب‌های navigational)
```tsx
import { Navbar, NavbarActions } from '@/components/layouts/navbar/navbar'
// مرجع: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/navbar/
```

### UserHero (header پروفایل)
```tsx
import { UserHero } from '@atlas/ui'
// مرجع: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/common/user-hero.tsx
```

---

## قوانین RTL (مخصوص پروژه‌های فارسی)

- از `start`/`end` به جای `left`/`right` در Tailwind استفاده کن: `ps-4` نه `pl-4`، `me-2` نه `mr-2`
- در breadcrumb از `ChevronLeft` (نه `ChevronRight`) برای جداکننده استفاده کن
- در Sheet موبایل برای sidebar: `side="right"` (sidebar از راست می‌آید در RTL)
- در Sheet برای drawer فرم: `side="left"` (از چپ/end می‌آید)
- تمام تاریخ‌ها باید جلالی باشند: `import { toJalali, toJalaliDateTime } from '@atlas/persian-date'`
- هرگز از `toLocaleDateString('fa-IR')` استفاده نکن

---

## فرآیند پیاده‌سازی صفحه جدید — گام به گام

```
۱. تعیین نوع صفحه (لیست / جزئیات / فرم / داشبورد / گزارش)

۲. پیدا کردن معادل در vendor/metronic/:
   - اول در metronic-tailwind-react-demos/ بگرد
   - اگر نبود در metronic-tailwind-react-concepts/ بگرد
   - اگر نبود در metronic-tailwind-html-demos/dist/ به عنوان مرجع بصری استفاده کن

۳. مطالعه ساختار فولدر صفحه مترونیک:
   - چه فایل‌هایی دارد؟ (page, layout, components, constants, forms, hooks)
   - چه کامپوننت‌هایی import کرده؟
   - dependency خارجی دارد؟

۴. ایجاد ساختار فولدر مشابه در پروژه

۵. کپی page.tsx از مترونیک → تغییر import path به aliases پروژه (@/)

۶. کپی کامپوننت‌های مورد نیاز که در پروژه نیستند

۷. جایگزینی محتوا (label، data، field name) با محتوای پروژه

۸. اتصال به API واقعی (جایگزینی mock data با fetch/useQuery)

۹. اعمال RTL و تاریخ جلالی

۱۰. typecheck: cd apps/etebar && npx tsc --noEmit
```

---

## نکات مهم درباره سازگاری با نسخه‌های آینده

- **هرگز** CSS مترونیک را override نکن — از design token استفاده کن
- **هرگز** کامپوننت مترونیک را patch نکن — اگر رفتار متفاوت نیاز داری، wrapper بساز
- هنگام آپدیت مترونیک، ابتدا `vendor/metronic/` را آپدیت کن، سپس diff بگیر و تغییرات را در پروژه اعمال کن
- از نام کلاس‌های مترونیک مستقیم در JSX استفاده نکن — فقط از کامپوننت‌های `@atlas/ui` استفاده کن تا با آپدیت خودکار sync بماند
- اگر کامپوننتی از مترونیک کپی شده، در بالای فایل مسیر منبع را ثبت کن:
  ```tsx
  // Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/data-grid.tsx
  ```

---

## File Upload (آپلود فایل)

**دو چیز متفاوت زیر یک اسم مشابه هستن — قاطی‌شون نکن:**
1. `useFileUpload` (این بخش): hook خودِ Metronic برای مدیریت state درگ‌اند‌دراپ (انتخاب/حذف فایل، پیش‌نمایش، اعتبارسنجی) — **هیچ آپلود واقعی به شبکه انجام نمی‌ده**. از `@atlas/ui` ایمپورت می‌شه.
2. `FileUpload` (کامپوننت آماده) + `useS3FileUpload`/`useMultiS3FileUpload` (هوک‌ها): ویجت اختصاصی Atlas که واقعاً فایل رو به S3 آپلود می‌کنه (از طریق `/api/upload`). این‌ها هم از `@atlas/ui` میان ولی مختص Atlas‌ان، نه از Metronic. اگه اپت مسیر `/api/upload` رو با همین قرارداد (`FormData` با `file`/`bucket`/`folder`، پاسخ `{success, data: {url, fileName, ...}}`) پیاده کرده، مستقیم از `<FileUpload bucket="..." folder="..." onUploadComplete={...} />` استفاده کن، نه اینکه از صفر بسازیش.

### ۱. `useFileUpload` مترونیک (فقط مدیریت state، بدون آپلود شبکه‌ای)

```tsx
import {
  formatBytes,
  useFileUpload,
  type FileMetadata,
  type FileWithPreview,
} from '@atlas/ui'

const [
  { isDragging, errors },
  { handleDragEnter, handleDragLeave, handleDragOver, handleDrop,
    openFileDialog, getInputProps, removeFile, clearFiles },
] = useFileUpload({
  maxFiles: 5,
  maxSize: 10 * 1024 * 1024, // 10MB
  accept: '.xlsx,.csv',
  multiple: false,
  onFilesChange: (files) => { /* ... */ },
})

// Drag Zone
<div
  className={cn(
    'rounded-lg border border-dashed p-8 text-center transition-colors',
    isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25',
  )}
  onDragEnter={handleDragEnter}
  onDragLeave={handleDragLeave}
  onDragOver={handleDragOver}
  onDrop={handleDrop}
>
  <input {...getInputProps()} className="sr-only" />
  <Button onClick={openFileDialog}>انتخاب فایل</Button>
</div>
```

### ۲. `FileUpload` ویجت آپلود واقعی به S3 (اختصاصی Atlas)

```tsx
import { FileUpload } from '@atlas/ui'

<FileUpload
  bucket="invoices"
  folder="2025/04"
  accept="application/pdf,image/*"
  maxSize={10}
  autoUpload
  onUploadComplete={(url, fileName) => form.setValue('invoiceFileUrl', url)}
/>
```

> برای صفحه import ساده (CSV/Excel)، می‌توان از `<Textarea>` + `<Button>` نیز استفاده کرد — مرجع: `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/import-members/`

---

## Avatar / AvatarGroup

```tsx
import { Avatar, AvatarImage, AvatarFallback, AvatarStatus } from '@atlas/ui'
import { AvatarGroup } from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/avatar.tsx

// AvatarStatus variants: online | offline | busy | away
<Avatar>
  <AvatarImage src="/media/avatars/300-1.png" alt="نام کاربر" />
  <AvatarFallback>ن ک</AvatarFallback>
  <AvatarStatus variant="online" />
</Avatar>

// Group
<AvatarGroup limit={3}>
  <Avatar><AvatarImage src="..." /><AvatarFallback>الف</AvatarFallback></Avatar>
  <Avatar><AvatarImage src="..." /><AvatarFallback>ب</AvatarFallback></Avatar>
</AvatarGroup>
```

---

## Checkbox / Switch / RadioGroup

```tsx
import { Checkbox } from '@atlas/ui'
import { Switch } from '@atlas/ui'
import { RadioGroup, RadioGroupItem } from '@atlas/ui'
import { Label } from '@atlas/ui'

// Checkbox با Label
<div className="flex items-center gap-2">
  <Checkbox id="option1" />
  <Label htmlFor="option1">گزینه اول</Label>
</div>

// Switch
<div className="flex items-center gap-2">
  <Switch id="active" checked={isActive} onCheckedChange={setIsActive} />
  <Label htmlFor="active">فعال</Label>
</div>

// RadioGroup
<RadioGroup defaultValue="a" className="gap-2">
  <div className="flex items-center gap-2">
    <RadioGroupItem value="a" id="r1" />
    <Label htmlFor="r1">گزینه الف</Label>
  </div>
</RadioGroup>
```

---

## Skeleton / Progress

```tsx
import { Skeleton } from '@atlas/ui'
import { Progress } from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/skeleton.tsx

// Skeleton — loading placeholder
<Skeleton className="h-4 w-48" />
<Skeleton className="h-10 w-full rounded-lg" />

// Progress — نوار پیشرفت (0-100)
<Progress value={65} className="h-1.5" />
```

---

## Badge — مرجع کامل variants

```tsx
import { Badge } from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/badge.tsx

// variant: primary | secondary | success | warning | info | outline | destructive
// appearance: default | light | outline | ghost
// size: lg | md (default) | sm | xs
// shape: circle (برای نمایش عدد)

<Badge variant="success" appearance="light" size="sm">فعال</Badge>
<Badge variant="warning" appearance="light" size="sm">در انتظار</Badge>
<Badge variant="destructive" appearance="light" size="sm">غیرفعال</Badge>
<Badge variant="info" appearance="light" size="sm">در حال پردازش</Badge>
<Badge variant="outline" size="xs">جدید</Badge>
// برای تعداد/شمارنده
<Badge variant="primary" shape="circle" size="xs">۵</Badge>
```

---

## Chart (نمودار)

مترونیک از `recharts` با یک wrapper استفاده می‌کند:

```tsx
import {
  ChartContainer, ChartTooltip, ChartTooltipContent,
  type ChartConfig,
} from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/chart.tsx
// Dependency: pnpm add recharts

// مرجع نمونه کامل:
// vendor/metronic/metronic-tailwind-react-demos/app/(protected)/components/demo1/light-sidebar/components/earnings-chart.tsx

const chartConfig: ChartConfig = {
  revenue: { label: 'درآمد', color: 'var(--color-primary)' },
}

<ChartContainer config={chartConfig} className="h-[200px] w-full">
  {/* BarChart / LineChart / AreaChart از recharts */}
</ChartContainer>
```

> **نکته:** قبل از استفاده، `recharts` را در package.json اپ مربوطه اضافه کن.

---

## Sonner — کامپوننت مترونیکی (توصیه‌شده)

به جای import مستقیم از `sonner`، از کامپوننت wrapper مترونیک استفاده کن:

```tsx
// در layout.tsx:
import { Toaster } from '@atlas/ui'  // ← wrapper مترونیک (نه 'sonner')
<Toaster position="top-center" closeButton dir="rtl" />
```

این wrapper کلاس‌های مترونیک را اعمال می‌کند و با `has-[[role=alert]]` سازگار است که `toast.custom(<Alert>)` درست رندر شود.

---

## Layout Demos — ۱۰ مدل آماده مترونیک

مترونیک ۱۰ layout آماده دارد. هر پروژه باید **یک** layout انتخاب کند و تمام صفحات از آن پیروی کنند.

| Demo | نوع منو اصلی | ساختار | body class | مناسب برای |
|------|-------------|--------|-----------|-----------|
| **demo1** | Sidebar (AccordionMenu) + MegaMenu در header | Sidebar ثابت + Header ثابت | `demo1 sidebar-fixed header-fixed` | admin panel عمومی — **etebar از این استفاده می‌کند** |
| **demo2** | Navbar افقی (Menubar) | Header ثابت + Navbar زیر header | `demo2` | SaaS / داشبورد بدون sidebar |
| **demo3** | Sidebar (AccordionMenu) + Navbar افقی | Sidebar + Navbar ترکیبی | `demo3` | پورتال با دو سطح ناوبری |
| **demo4** | Sidebar دوتایی (primary icon + secondary full) | Sidebar دوگانه + Header | `demo4` | اپ‌های پیچیده با دسته‌بندی زیاد |
| **demo5** | Sidebar (AccordionMenu) + Navbar | Sidebar کشویی + Header | `demo5` | مشابه demo3 با sticky header |
| **demo6** | Sidebar icon-only (AccordionMenu compact) | Sidebar باریک + Toolbar | `demo6` | نمای فشرده، مناسب موبایل-فرست |
| **demo7** | MegaMenu header-only (NavigationMenu) | بدون sidebar، Header کامل | `demo7` | سایت‌های محتوامحور / فروشگاه |
| **demo8** | Sidebar با DropdownMenu | Sidebar ثابت + Header | `demo8` | اپ‌های ساده با منوی کوچک |
| **demo9** | MegaMenu + Navbar | Header کامل + Navbar | `demo9` | multi-section app با sticky |
| **demo10** | Sidebar دوتایی compact | Sidebar دوگانه فشرده | `demo10` | مشابه demo4 با طراحی متفاوت |

> **قانون:** Layout انتخاب‌شده برای پروژه را عوض نکن. همه صفحات پروژه باید از همان layout پیروی کنند.

---

## Demo1 — Layout مورد استفاده در Etebar

```
Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo1/
├── layout.tsx              ← layout اصلی
└── components/
    ├── sidebar.tsx         ← wrapper sidebar
    ├── sidebar-header.tsx  ← لوگو + collapse toggle
    ├── sidebar-menu.tsx    ← منوی AccordionMenu
    ├── header.tsx          ← header ثابت بالا
    ├── mega-menu.tsx       ← منوی mega در header (desktop)
    ├── mega-menu-mobile.tsx← منوی موبایل
    ├── breadcrumb.tsx      ← breadcrumb زیر header
    ├── toolbar.tsx         ← نوار عملیات per-page
    ├── content.tsx         ← wrapper محتوا
    └── footer.tsx
```

**Body classes که باید در layout.tsx set شوند:**
```tsx
document.body.classList.add('demo1', 'sidebar-fixed', 'header-fixed')
// هنگام collapse sidebar:
document.body.classList.add('sidebar-collapse')
// بعد از initialize:
document.body.classList.add('layout-initialized')
```

**پیاده‌سازی در etebar:**
```
apps/etebar/components/layouts/
├── dashboard-layout.tsx    ← معادل layout.tsx
├── sidebar/
│   ├── sidebar.tsx
│   ├── sidebar-menu.tsx    ← از AccordionMenu + config/menu.ts
│   └── sidebar-footer.tsx
├── header/
│   ├── header.tsx
│   ├── header-breadcrumb.tsx
│   └── header-user-menu.tsx
└── footer/
    └── footer.tsx
```

---

## انواع منو در مترونیک

### ۱. AccordionMenu — منوی Sidebar (پرکاربردترین)

استفاده در: demo1, demo3, demo5, demo6, demo8 (sidebar)

```tsx
import {
  AccordionMenu, AccordionMenuGroup, AccordionMenuItem,
  AccordionMenuLabel, AccordionMenuSub, AccordionMenuSubContent,
  AccordionMenuSubTrigger, AccordionMenuIndicator,
  AccordionMenuSeparator, type AccordionMenuClassNames,
} from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/accordion-menu.tsx

// ساختار menu config:
// apps/etebar/config/menu.ts
export interface MenuItem {
  title?: string
  path?: string
  icon?: string       // نام KeenIcon
  badge?: string
  children?: MenuItem[]
  roles?: string[]
  separator?: boolean
  heading?: string    // عنوان گروه
}

// پیاده‌سازی با classNames سفارشی:
const classNames: AccordionMenuClassNames = {
  root: 'lg:ps-1 space-y-3',
  group: 'gap-px',
  label: 'uppercase text-xs font-medium text-muted-foreground/70 pt-2.25 pb-px',
  item: 'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
  subTrigger: 'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
  subContent: 'py-0',
  indicator: '',
}

<AccordionMenu type="multiple" matchPath={matchPath} classNames={classNames}>
  <AccordionMenuGroup>
    <AccordionMenuLabel>داشبورد</AccordionMenuLabel>
    <AccordionMenuItem path="/dashboard" value="/dashboard">
      <KeenIcon icon="home-2" /><span>خانه</span>
    </AccordionMenuItem>
    <AccordionMenuSub value="credits">
      <AccordionMenuSubTrigger>
        <KeenIcon icon="wallet" /><span>اعتبارات</span>
        <AccordionMenuIndicator />
      </AccordionMenuSubTrigger>
      <AccordionMenuSubContent>
        <AccordionMenuItem path="/dashboard/credits" value="/dashboard/credits">
          <span>لیست اعتبارات</span>
        </AccordionMenuItem>
      </AccordionMenuSubContent>
    </AccordionMenuSub>
  </AccordionMenuGroup>
</AccordionMenu>
```

### ۲. Menubar — منوی Navbar افقی

استفاده در: demo2, demo3 (navbar افقی)

```tsx
import {
  Menubar, MenubarMenu, MenubarTrigger, MenubarContent,
  MenubarItem, MenubarSub, MenubarSubTrigger, MenubarSubContent,
} from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/menubar.tsx

<Menubar className="border-0 bg-transparent p-0">
  <MenubarMenu>
    <MenubarTrigger className="rounded-none border-b-2 border-transparent bg-transparent hover:bg-transparent data-[state=open]:border-primary">
      داشبورد
    </MenubarTrigger>
    <MenubarContent>
      <MenubarItem asChild>
        <Link href="/dashboard">خانه</Link>
      </MenubarItem>
      <MenubarSub>
        <MenubarSubTrigger>گزارش‌ها</MenubarSubTrigger>
        <MenubarSubContent>
          <MenubarItem asChild><Link href="/reports">گزارش کلی</Link></MenubarItem>
        </MenubarSubContent>
      </MenubarSub>
    </MenubarContent>
  </MenubarMenu>
</Menubar>
```

### ۳. NavigationMenu — MegaMenu header

استفاده در: demo1, demo7, demo9 (mega menu در header)

```tsx
import {
  NavigationMenu, NavigationMenuList, NavigationMenuItem,
  NavigationMenuTrigger, NavigationMenuContent, NavigationMenuLink,
} from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/ui/navigation-menu.tsx

// مرجع کامل:
// vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo1/components/mega-menu.tsx

<NavigationMenu>
  <NavigationMenuList className="gap-0">
    <NavigationMenuItem>
      <NavigationMenuTrigger className="...">پرسنل</NavigationMenuTrigger>
      <NavigationMenuContent>
        {/* grid از لینک‌ها + توضیح */}
        <div className="grid grid-cols-2 gap-2 p-4 w-[500px]">
          <NavigationMenuLink asChild>
            <Link href="/dashboard/personnel">لیست پرسنل</Link>
          </NavigationMenuLink>
        </div>
      </NavigationMenuContent>
    </NavigationMenuItem>
  </NavigationMenuList>
</NavigationMenu>
```

### ۴. DropdownMenu Sidebar — منوی Sidebar کوچک

استفاده در: demo8 (sidebar با آیتم کم)

منوی sidebar که هر آیتم با hover یک DropdownMenu باز می‌کند. مناسب وقتی تعداد آیتم‌ها کم است.
مرجع: `vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo8/components/sidebar-menu.tsx`

### ۵. Dual Sidebar — sidebar icon + sidebar کامل

استفاده در: demo4, demo10

دو sidebar: یکی باریک با icon-only (primary) و یکی کامل که با hover/click primary باز می‌شود (secondary).
مرجع: `vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo4/components/`

---

## Auth Layouts — دو مدل صفحه ورود

```
Source: vendor/metronic/metronic-tailwind-react-demos/app/(auth)/layouts/
```

### Branded Layout (مورد استفاده در etebar)

صفحه دو‌ستونی: ستون چپ فرم ورود (داخل Card)، ستون راست تصویر پس‌زمینه + متن تبلیغاتی.

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(auth)/layouts/branded.tsx
// ساختار:
<div className="grid lg:grid-cols-2 grow">
  {/* ستون فرم */}
  <div className="flex justify-center items-center p-8 lg:p-10 order-2 lg:order-1">
    <Card className="w-full max-w-[400px]"><CardContent>{children}</CardContent></Card>
  </div>
  {/* ستون تصویر */}
  <div className="lg:rounded-xl lg:border lg:m-5 order-1 lg:order-2 bg-cover branded-bg">
    <div className="p-8 lg:p-16">{/* عنوان و توضیح */}</div>
  </div>
</div>
// تصویر پس‌زمینه از طریق CSS class (dark mode هم پشتیبانی می‌شود):
// .branded-bg { background-image: url('/media/images/...') }
// .dark .branded-bg { background-image: url('/media/images/...-dark.png') }
```

### Classic Layout

فرم ورود وسط صفحه روی پس‌زمینه تصویردار (یک‌ستونه، لوگو بالا، Card وسط).

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(auth)/layouts/classic.tsx
<div className="flex flex-col items-center justify-center grow bg-center bg-cover page-bg">
  <Link href="/"><img src={toAbsoluteUrl('/media/app/tavonigas.png')} className="h-[35px]" /></Link>
  <Card className="w-full max-w-[400px]"><CardContent>{children}</CardContent></Card>
</div>
// .page-bg { background-image: url('/media/images/...') }
```

**صفحات auth موجود:**
- `signin/` — ورود با ایمیل/رمز
- `signup/` — ثبت‌نام
- `reset-password/` — فراموشی رمز
- `change-password/` — تغییر رمز
- `verify-email/` — تأیید ایمیل

> **قانون:** در RTL، ترتیب ستون‌ها برعکس می‌شود — تصویر در سمت چپ و فرم در سمت راست.  
> `order-2 lg:order-1` و `order-1 lg:order-2` را با توجه به RTL تنظیم کن.

---

## Menu Config — ساختار فایل تنظیمات منو

```tsx
// apps/etebar/config/menu.ts — فایل تنظیمات منوی پروژه
// معادل: vendor/metronic/metronic-tailwind-react-demos/config/menu.config.tsx

export interface MenuItem {
  title?: string        // عنوان آیتم
  path?: string         // مسیر لینک
  icon?: string         // نام KeenIcon
  badge?: string        // متن badge (مثلاً "جدید" یا تعداد)
  heading?: string      // تبدیل به عنوان گروه (separator بصری)
  separator?: boolean   // خط جداکننده
  children?: MenuItem[] // زیرمنو (باعث accordion می‌شود)
  roles?: string[]      // نقش‌های مجاز برای نمایش
  permissions?: string[]
  disabled?: boolean    // غیرفعال
}

export type MenuConfig = MenuItem[]
```

**useMenu hook — تشخیص active state:**
```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-menu.ts
import { useMenu } from '@/hooks/use-menu'
const { isActive, hasActiveChild } = useMenu(pathname)
// isActive(path) → true اگر pathname با path تطابق دارد
// hasActiveChild(children) → true اگر یکی از فرزندان active است
```

---

## Hooks — مترونیک

### useIsMobile

تشخیص موبایل بر اساس breakpoint مترونیک (992px). با media query کار می‌کند، نه فقط SSR-safe.

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-mobile.tsx
// مرکزی شده در @atlas/ui
import { useIsMobile } from '@atlas/ui'

const isMobile = useIsMobile()  // true زیر 992px
// در layout: شرط نمایش sidebar به عنوان Sheet در موبایل
```

> **نکته:** breakpoint مترونیک 992px است (نه 768px معمول Tailwind). این با `lg:` در Tailwind هم‌تراز است.

---

### useBodyClass

اضافه/حذف کلاس به `document.body` با cleanup خودکار. ضروری برای layout initialization.

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-body-class.ts
// در etebar موجود نیست — باید از demos کپی شود اگر نیاز بود
import { useBodyClass } from '@/hooks/use-body-class'

// استفاده در layout (multi-line string پشتیبانی می‌کند):
useBodyClass(`
  demo1
  sidebar-fixed
  header-fixed
`)
// cleanup خودکار هنگام unmount
```

---

### useCopyToClipboard

کپی به clipboard با بازگشت `isCopied` برای نمایش feedback موقت.

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-copy-to-clipboard.ts
// مرکزی شده در @atlas/ui
import { useCopyToClipboard } from '@atlas/ui'

const { isCopied, copyToClipboard } = useCopyToClipboard({ timeout: 2000 })

<Button onClick={() => copyToClipboard(text)}>
  {isCopied ? <KeenIcon icon="check" /> : <KeenIcon icon="copy" />}
  {isCopied ? 'کپی شد' : 'کپی'}
</Button>
```

---

### useMounted

جلوگیری از hydration mismatch در SSR — قبل از render client-only محتوا.

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-mounted.ts
// مرکزی شده در @atlas/ui
import { useMounted } from '@atlas/ui'

const mounted = useMounted()
if (!mounted) return null  // یا skeleton
// بعد از این خط: window, localStorage و ... امن هستند
```

---

### useScrollPosition

دریافت scroll position صفحه یا یک element خاص. برای sticky header / lazy load.

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-scroll-position.ts
// در etebar موجود است: apps/etebar/hooks/use-scroll-position.ts
import { useScrollPosition } from '@/hooks/use-scroll-position'

const scrollY = useScrollPosition()  // scroll کل صفحه

// یا scroll یک element:
const ref = useRef<HTMLDivElement>(null)
const scrollY = useScrollPosition({ targetRef: ref })

// مثال: sticky header بعد از 200px
const isSticky = scrollY > 200
```

---

### useSliderInput

همگام‌سازی Slider + Input عددی برای فیلتر range. مناسب فیلتر قیمت/مقدار.

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-slider-input.ts
// در etebar موجود نیست
import { useSliderInput } from '@/hooks/use-slider-input'
import { Slider } from '@atlas/ui'

const { sliderValues, inputValues, handleSliderChange, handleInputChange, validateAndUpdateValue } =
  useSliderInput({ minValue: 0, maxValue: 10_000_000, initialValue: [0, 10_000_000] })

<Slider
  min={0} max={10_000_000} step={100_000}
  value={sliderValues}
  onValueChange={handleSliderChange}
/>
<Input
  value={inputValues[0]}
  onChange={(e) => handleInputChange(e, 0)}
  onBlur={() => validateAndUpdateValue(inputValues[0], 0)}
/>
```

---

### useViewport

ابعاد پنجره در real-time. مراقب SSR: `window` در سرور وجود ندارد — با `useMounted` ترکیب کن.

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-viewport.ts
// در etebar موجود نیست
import { useViewport } from '@/hooks/use-viewport'

const [height, width] = useViewport()
// نکته: ابتدا useMounted بررسی کن چون hook از window.innerWidth استفاده می‌کند
```

---

### useDebounce — اضافه‌شده در etebar

این hook در demos نیست ولی در etebar نوشته شده. برای جستجو و فیلتر.

```tsx
// apps/etebar/hooks/use-debounce.ts
import { useDebounce } from '@/hooks/use-debounce'

const [search, setSearch] = useState('')
const debouncedSearch = useDebounce(search, 300)

useEffect(() => {
  // fetch فقط پس از 300ms بی‌تحرکی
}, [debouncedSearch])
```

---

### useNumberInput — اضافه‌شده در etebar

تبدیل اعداد فارسی به لاتین + format با جداکننده هزارگان. برای فیلدهای عددی فارسی.

```tsx
// apps/etebar/hooks/use-number-input.ts
import { useNumberInput } from '@/hooks/use-number-input'

const { display, onChange, reset } = useNumberInput(initialAmount)

<Input
  value={display}              // نمایش: "۱,۲۳۴,۰۰۰"
  onChange={(e) => {
    const num = onChange(e.target.value)  // برمی‌گرداند: 1234000
    form.setValue('amount', num)
  }}
  inputMode="numeric"
  dir="ltr"
/>
```

---

## Helpers & Utils — مترونیک

توابع کمکی موجود در `lib/helpers.ts` demos. برخی در پروژه وجود دارند، برخی باید کپی شوند:

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/lib/helpers.ts

// ساخت URL مطلق با احتساب NEXT_PUBLIC_BASE_PATH
toAbsoluteUrl('/media/avatars/300-1.png')
// مثال استفاده: src تصاویر media مترونیک

// استخراج حروف اول نام (برای Avatar fallback)
getInitials('علی محمدی')       // → 'عم'
getInitials('علی محمدی', 1)   // → 'ع'

// نمایش زمان نسبی (انگلیسی — برای فارسی از @atlas/persian-date استفاده کن)
timeAgo(new Date())   // → 'just now'

// throttle و debounce (اگر hook کافی نبود)
import { throttle, debounce } from '@/lib/helpers'
```

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/lib/dom.ts
// دریافت ارتفاع element با احتساب margin (برای محاسبه scroll offset)
import { getHeight } from '@/lib/dom'
getHeight(ref.current)  // height + marginTop + marginBottom
```

> **قانون:** `toAbsoluteUrl` را فقط برای تصاویر media مترونیک (زیر `public/media/`) استفاده کن.  
> برای URL های API از متغیرهای env مستقیم استفاده کن.

---

## چک‌لیست قبل از commit

- [ ] صفحه از یک مرجع مترونیک کپی شده (مسیر مرجع در کامنت اول فایل)
- [ ] هیچ المانی از قالب مترونیک حذف نشده
- [ ] ساختار فولدر با مترونیک هم‌تراز است
- [ ] import‌ها از `@atlas/ui` هستند نه inline style
- [ ] تاریخ‌ها جلالی هستند (`toJalali`)
- [ ] RTL: از `start`/`end` استفاده شده
- [ ] `npx tsc --noEmit` بدون خطا است
- [ ] `pnpm lint` بدون خطا است

---

## Button — props کامل

```tsx
// variants: primary | mono | destructive | secondary | outline | dashed | ghost | dim | foreground | inverse
// ⚠️ success و warning وجود ندارد — از secondary یا outline استفاده کن
// size: lg | md (default) | sm | icon
// shape: default | circle
// mode: default | icon | link | input
// underlined: solid | dashed  (فقط با mode="link")

// لینک‌مانند
<Button mode="link" asChild><Link href="/path">متن</Link></Button>
<Button mode="link" underlined="dashed" asChild><Link href="/path">متن</Link></Button>

// icon-only
<Button size="icon" variant="ghost"><KeenIcon icon="dots-vertical" /></Button>

// دایره‌ای
<Button shape="circle" variant="primary">+</Button>
```

---

## Tabs — variants کامل

```tsx
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@atlas/ui'
// variant: default (با پس‌زمینه) | line (زیرخط — پرکاربردترین) | button
// size: lg | md | sm | xs
// shape: default | pill

// line — برای header صفحات
<Tabs defaultValue="all">
  <TabsList variant="line" className="w-full px-5 mb-5">
    <TabsTrigger value="all">همه</TabsTrigger>
    <TabsTrigger value="active">فعال</TabsTrigger>
  </TabsList>
  <TabsContent value="all">...</TabsContent>
</Tabs>
```

---

## Dialog — DialogBody

مترونیک `DialogBody` را اضافه کرده که padding داخلی dialog را کنترل می‌کند:

```tsx
import {
  Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogBody, DialogFooter, DialogClose,
} from '@atlas/ui'

<Dialog>
  <DialogTrigger asChild><Button>باز کن</Button></DialogTrigger>
  <DialogContent className="max-w-lg">
    <DialogHeader className="border-0">
      <DialogTitle>عنوان</DialogTitle>
      <DialogDescription>توضیح</DialogDescription>
    </DialogHeader>
    <DialogBody className="flex flex-col gap-4 py-4">
      {/* محتوا */}
    </DialogBody>
    <DialogFooter>
      <DialogClose asChild><Button variant="outline">انصراف</Button></DialogClose>
      <Button>تأیید</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

---

## Sheet — SheetBody (کامل)

```tsx
import {
  Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle,
  SheetBody, SheetFooter, SheetClose,
} from '@atlas/ui'

// در RTL:
// side="left"  → drawer فرم از انتهای صفحه (end/چپ)
// side="right" → sidebar موبایل از ابتدا (start/راست)

<Sheet>
  <SheetTrigger asChild><Button>باز کن</Button></SheetTrigger>
  <SheetContent side="left" className="p-0 gap-0 sm:w-[500px] sm:max-w-none">
    <SheetHeader className="p-5 border-b border-border">
      <SheetTitle>عنوان drawer</SheetTitle>
    </SheetHeader>
    <SheetBody className="p-5">
      {/* محتوا */}
    </SheetBody>
    <SheetFooter className="p-5 border-t border-border">
      <SheetClose asChild><Button variant="outline">بستن</Button></SheetClose>
      <Button>ذخیره</Button>
    </SheetFooter>
  </SheetContent>
</Sheet>
```

---

## Topbar Components — چت، اعلانات، جستجو، منوی کاربر

همه از یک `trigger` prop می‌گیرند.
```
Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/topbar/
```

### SearchDialog

```tsx
// Source: ...partials/dialogs/search/search-dialog.tsx
// ساختار: Dialog + Input + Tabs (mixed/users/docs/settings) + ScrollArea
// اجزا: SearchMixed | SearchUsers | SearchDocs | SearchSettings | SearchEmpty | SearchNoResults
<SearchDialog trigger={<Button variant="ghost" size="icon"><KeenIcon icon="magnifier" /></Button>} />
```

### NotificationsSheet

```tsx
// Source: ...partials/topbar/notifications-sheet.tsx
// ساختار: Sheet (side="left") + Tabs (all/inbox/alerts) + ScrollArea + notification items
// هر آیتم اعلان در notifications/item-*.tsx
<NotificationsSheet
  trigger={
    <Button variant="ghost" size="icon" className="relative">
      <KeenIcon icon="notification" />
      <Badge variant="primary" shape="circle" size="xs" className="absolute -top-1 -end-1">۳</Badge>
    </Button>
  }
/>
```

### ChatSheet

```tsx
// Source: ...partials/topbar/chat-sheet.tsx
// ساختار: Sheet + لیست مکالمات + پیام‌های in/out + Input ارسال
// نوع پیام: { avatar, text, time, in?: boolean, out?: boolean, read?: boolean }
<ChatSheet trigger={<Button variant="ghost" size="icon"><KeenIcon icon="message-text" /></Button>} />
```

### UserDropdownMenu

```tsx
// Source: ...partials/topbar/user-dropdown-menu.tsx
// از next-auth/react (useSession, signOut) و next-themes (useTheme) استفاده می‌کند
// شامل: avatar + نام + لینک‌های پروفایل + toggle تم dark/light + signOut
<UserDropdownMenu trigger={<Avatar>...</Avatar>} />
```

---

## Empty State

### Starter component (card خالی با CTA)

```tsx
import { Starter } from '@/components/partials/common/starter'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/common/starter.tsx

<Starter
  image={
    <>
      <img src="/media/illustrations/11.svg" className="dark:hidden max-h-[170px]" alt="" />
      <img src="/media/illustrations/11-dark.svg" className="light:hidden max-h-[170px]" alt="" />
    </>
  }
  title="هنوز موردی ثبت نشده"
  subTitle={<>برای شروع <Link href="/create" className="link">اینجا کلیک کن</Link></>}
  engage={{ path: '/create', btnColor: '', label: 'افزودن اول' }}
/>
```

### Empty inline (داخل Card)

```tsx
// مرجع: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/empty/components/empty.tsx
<Card className="p-8 lg:p-12">
  <CardContent>
    <div className="grid justify-center py-5">
      <img src="/media/illustrations/11.svg" className="dark:hidden max-h-[170px]" alt="" />
      <img src="/media/illustrations/11-dark.svg" className="light:hidden max-h-[170px]" alt="" />
    </div>
    <div className="text-lg font-medium text-mono text-center">هنوز موردی وجود ندارد</div>
    <p className="text-sm text-secondary-foreground text-center">
      برای شروع <Link href="/create" className="text-sm font-medium link">اینجا کلیک کن</Link>
    </p>
  </CardContent>
</Card>
```

**تصاویر illustrations:** `1.svg`–`20.svg` (برخی با `-dark` variant)، در `public/media/illustrations/`

---

## صفحات خطا

### error.tsx — خطای runtime در layout segment

```tsx
// apps/etebar/app/dashboard/error.tsx — نمونه موجود در پروژه
'use client'
import { Container } from '@atlas/ui'
import { Alert, AlertIcon, AlertTitle, AlertDescription } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Container>
      <Alert variant="destructive" appearance="light">
        <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
        <AlertTitle>خطایی رخ داده است</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
        <Button variant="outline" size="sm" className="mt-2" onClick={reset}>تلاش مجدد</Button>
      </Alert>
    </Container>
  )
}
```

### not-found.tsx — صفحه ۴۰۴

بصری مرجع: `vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/authentication/error-404.html`

```tsx
// app/not-found.tsx
import Link from 'next/link'
import { Button } from '@atlas/ui'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-6 text-center p-8">
      <div className="text-8xl font-bold text-muted-foreground/30">404</div>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-mono">صفحه پیدا نشد</h1>
        <p className="text-secondary-foreground max-w-md">
          صفحه‌ای که دنبال آن می‌گردید وجود ندارد یا جابجا شده است.
        </p>
      </div>
      <Button asChild><Link href="/dashboard">بازگشت به داشبورد</Link></Button>
    </div>
  )
}
```

### app/error.tsx — خطای global (۵۰۰)

بصری مرجع: `vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/authentication/error-500.html`

```tsx
'use client'
import { Button } from '@atlas/ui'

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html><body>
      <div className="flex flex-col items-center justify-center min-h-screen gap-6 text-center p-8">
        <div className="text-8xl font-bold text-muted-foreground/30">500</div>
        <h1 className="text-2xl font-semibold">خطای سرور</h1>
        <p className="text-secondary-foreground">مشکلی پیش آمده. لطفاً دوباره تلاش کنید.</p>
        <Button onClick={reset}>تلاش مجدد</Button>
      </div>
    </body></html>
  )
}
```

---

## صفحه خوش‌آمدگویی و Get Started

```tsx
// مرجع: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/auth/welcome-message/
// ساختار: WelcomeMessageDialog (open=true هنگام ورود اول) + صفحه get-started

// WelcomeMessageDialog — modal با تصویر و CTA
// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/dialogs/welcome-message-dialog.tsx
import { WelcomeMessageDialog } from '@/components/partials/dialogs/welcome-message-dialog'

const [showWelcome, setShowWelcome] = useState(isFirstLogin)
<WelcomeMessageDialog open={showWelcome} onOpenChange={() => setShowWelcome(false)} />

// AccountDeactivatedDialog — modal برای حساب غیرفعال
// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/dialogs/account-deactivated-dialog.tsx
```

---

## Loading States

### ScreenLoader — full screen (قبل از initialize)

```tsx
import { ScreenLoader } from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/common/screen-loader.tsx
// نمایش: لوگو + متن Loading (ترجمه‌شده با i18n) در مرکز صفحه (fixed inset-0 z-50)
// کاربرد: در layout.tsx قبل از اینکه layout-initialized class اضافه شود
// src (اختیاری): مسیر لوگوی اپ، پیش‌فرض generic Metronic — هرگز لوگوی یک اپ خاص رو در core هاردکد نکن

{!isLayoutInitialized && <ScreenLoader src="/media/app/mini-logo.svg" />}
```

### ContentLoader — داخل صفحه

```tsx
import { ContentLoader } from '@atlas/ui'
// Source: vendor/metronic/metronic-tailwind-react-demos/components/common/content-loader.tsx
// نمایش: spinner انیمیشن + متن Loading، وسط‌چین

{isLoading ? <ContentLoader className="h-64" /> : <DataTable ... />}
```

---

## Partials — کامپوننت‌های آماده

### Cards

| فایل | کاربرد |
|------|--------|
| `card-user-mini.tsx` | کارت کاربر فشرده (avatar + نام + نقش) |
| `card-project.tsx` | کارت پروژه (عنوان + progress + اعضا) |
| `card-project-row.tsx` | همان، نمای ردیفی برای لیست |
| `card-team.tsx` | کارت تیم (لوگو + اعضا) |
| `card-notification.tsx` | کارت اعلان (آیکون + متن + زمان) |
| `card-role.tsx` | کارت نقش/دسترسی با checkbox |
| `card-campaign.tsx` | کارت کمپین با progress bar |
| `card-add-new.tsx` | کارت دکمه افزودن (نقطه‌چین) |

```tsx
// مثال card-add-new
// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/cards/card-add-new.tsx
<Card className="border-dashed border-2 hover:border-primary cursor-pointer transition-colors">
  <CardContent className="flex flex-col items-center justify-center gap-2 py-10">
    <KeenIcon icon="plus-circle" className="size-8 text-muted-foreground" />
    <span className="text-sm text-muted-foreground">افزودن جدید</span>
  </CardContent>
</Card>
```

### Activities / Timeline

```tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/activities/
// timeline-item.tsx — آیتم با avatar + متن + زمان
// project-status.tsx — وضعیت با badge
// login.tsx — رویداد ورود با IP و دستگاه

// الگوی timeline:
<div className="flex flex-col gap-3">
  {items.map(item => (
    <div key={item.id} className="flex items-start gap-3">
      <Avatar className="size-8 shrink-0">
        <AvatarImage src={item.avatar} />
        <AvatarFallback>{getInitials(item.name)}</AvatarFallback>
      </Avatar>
      <div className="flex flex-col gap-0.5 flex-1">
        <span className="text-sm font-medium">{item.title}</span>
        <span className="text-xs text-muted-foreground">{toJalaliDateTime(item.date)}</span>
      </div>
    </div>
  ))}
</div>
```

### Common Partials

| فایل | کاربرد |
|------|--------|
| `user-hero.tsx` | header پروفایل با cover image + avatar + نام + tabs |
| `toolbar.tsx` | Toolbar با breadcrumb و عنوان پویا از route |
| `faq.tsx` | accordion سوالات متداول |
| `help.tsx` | card کمک با لینک‌های پشتیبانی |
| `rating.tsx` | ستاره‌های امتیازدهی |
| `avatar-input.tsx` | آپلود avatar با پیش‌نمایش + حذف |
| `hexagon-badge.tsx` | badge شش‌ضلعی برای سطح/رتبه |

---

## Container و Toolbar

هر صفحه dashboard از این ساختار پیروی می‌کند:

```tsx
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
// Container: width='fixed' (max-w-[1320px]) | 'fluid' — از settings.container پیروی می‌کند
// Toolbar: flex row با justify-between، همیشه داخل Container

export default function MyPage() {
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
        {/* محتوای اصلی */}
      </Container>
    </>
  )
}
```

### SettingsProvider — پیش‌نیاز `Container`

`Container` مقدار `width` رو از `useSettings()` می‌خونه (هر دو در `@atlas/ui`، generic روی `initialSettings`). بدون mount‌کردن provider، `useSettings()` throw می‌کنه. هر اپ باید در root layout خودش این رو داشته باشه:

```tsx
// apps/<app>/config/settings.config.ts
export interface Settings {
  container: 'fixed' | 'fluid'
  layout: string
  layouts: { demo1: { sidebarCollapse: boolean; sidebarTheme: 'light' | 'dark' } }
}
export const APP_SETTINGS: Settings = {
  layout: 'demo1', // مطابق دموی Metronic که این اپ ازش استفاده می‌کنه (etebar/mizban/payroll = demo1، ai-print = demo8)
  container: 'fixed',
  layouts: { demo1: { sidebarCollapse: false, sidebarTheme: 'light' } },
}
```

```tsx
// apps/<app>/app/providers.tsx (یا هرجا که سایر Providerها mount می‌شن)
import { SettingsProvider } from '@atlas/ui'
import { APP_SETTINGS } from '@/config/settings.config'

<SettingsProvider initialSettings={APP_SETTINGS}>
  {/* بقیه‌ی providerها */}
</SettingsProvider>
```

