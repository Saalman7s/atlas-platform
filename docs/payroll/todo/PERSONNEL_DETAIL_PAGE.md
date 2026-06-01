# صفحه جزئیات پرسنل — سامانه فیش حقوقی

> **هدف**: ایجاد صفحه جزئیات و پروفایل پرسنل با نمایش تاریخچه فیش‌های حقوقی

---

## 📋 وضعیت فعلی

### صفحات موجود
- ✅ `/dashboard/personnel` — لیست پرسنل (با قابلیت جستجو، ویرایش، حذف)
- ✅ `/dashboard/personnel/new` — افزودن پرسنل جدید
- ✅ `/dashboard/personnel/bulk-import` — ورود دسته‌ای پرسنل
- ✅ `/dashboard/contracts/[id]/personnel` — لیست پرسنل یک پیمان
- ✅ `/dashboard/payroll-items/[id]` — جزئیات یک فیش حقوقی
- ✅ `/portal/payslips` — لیست فیش‌های حقوقی برای خود پرسنل (portal)

### صفحات ناموجود
- ❌ `/dashboard/personnel/[id]` — جزئیات و پروفایل پرسنل (نیاز به پیاده‌سازی)

---

## 🎯 مشکل

در صفحه لیست پرسنل پیمان (`/dashboard/contracts/[id]/personnel`)، قبلاً `onRowClick` وجود داشت که به صفحه `/dashboard/payroll-items?personnelId=...` لینک می‌داد، ولی:
1. این صفحه وجود نداشت (404)
2. لینک حذف شد تا مشکل 404 حل بشه
3. حالا نیاز هست صفحه جزئیات پرسنل ایجاد بشه

---

## 🎨 طراحی صفحه جدید

### مسیر
`/dashboard/personnel/[id]`

### ساختار صفحه
```
apps/payroll/app/dashboard/personnel/[id]/
├── page.tsx                          # صفحه اصلی
├── layout.tsx                        # Layout با tabs
└── components/
    ├── personnel-hero.tsx            # Header با اطلاعات اصلی پرسنل
    ├── personnel-info-card.tsx       # کارت اطلاعات کلی
    ├── payroll-items-table.tsx       # جدول تاریخچه فیش‌های حقوقی
    └── personnel-context.tsx         # Context برای share کردن data
```

### تب‌ها (Tabs)
1. **اطلاعات کلی** (`/dashboard/personnel/[id]`)
   - اطلاعات شخصی (نام، کد ملی، موبایل، کد پرسنلی)
   - اطلاعات پیمان
   - تاریخ استخدام / ترک کار
   - وضعیت (فعال/غیرفعال)

2. **فیش‌های حقوقی** (`/dashboard/personnel/[id]/payroll-items`)
   - جدول تاریخچه فیش‌ها
   - فیلتر بر اساس ماه/سال
   - لینک به جزئیات هر فیش
   - نمایش آمار (تعداد فیش‌ها، مجموع حقوق، و...)

3. **(اختیاری) تاریخچه تغییرات**
   - لاگ تغییرات اطلاعات پرسنل
   - چه کسی چه زمانی چه تغییری داده

---

## 🔧 API های مورد نیاز

### 1. GET `/api/payroll-personnel/[id]`
**وضعیت:** ✅ موجود

**پاسخ:**
```typescript
{
  success: true,
  data: {
    id: string
    firstName: string
    lastName: string
    nationalCode: string
    mobile: string | null
    personnelCode: string
    joinDate: Date | null
    leaveDate: Date | null
    isActive: boolean
    contract: {
      id: string
      name: string
      city: string
    }
    _count: {
      payrollItems: number
    }
  }
}
```

### 2. GET `/api/payroll-items?personnelId=[id]`
**وضعیت:** ❌ نیاز به پیاده‌سازی یا بررسی

**پارامترها:**
- `personnelId`: string (required)
- `page`: number (optional, default: 1)
- `limit`: number (optional, default: 10)
- `year`: number (optional)
- `month`: number (optional)

**پاسخ:**
```typescript
{
  success: true,
  data: [
    {
      id: string
      month: number
      year: number
      netPay: number
      totalIncome: number
      totalDeductions: number
      createdAt: string
      monthlyPayroll: {
        id: string
        title: string
      }
    }
  ],
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}
```

---

## 📝 کامپوننت‌ها

### PersonnelHero
**الهام از:** `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/`

**محتوا:**
- آواتار پرسنل
- نام و نام خانوادگی
- کد پرسنلی
- Badge وضعیت (فعال/غیرفعال)
- دکمه‌های عملیات (ویرایش، حذف)

### PersonnelInfoCard
**محتوا:**
- کد ملی
- موبایل
- پیمان
- تاریخ استخدام
- تاریخ ترک کار (اگر وجود داشته باشد)
- تاریخ ایجاد رکورد

### PayrollItemsTable
**الهام از:** `apps/payroll/app/portal/(protected)/payslips/page.tsx`

**ستون‌ها:**
- ماه و سال
- خالص پرداختی
- مجموع درآمد
- مجموع کسورات
- تاریخ ایجاد
- عملیات (مشاهده جزئیات)

---

## 🔗 لینک‌ها و Navigation

### اضافه کردن لینک به صفحه جدید

#### 1. در لیست پرسنل (`/dashboard/personnel/page.tsx`)
**مکان:** action menu (DropdownMenu)

```tsx
<DropdownMenuItem onClick={() => router.push(`/dashboard/personnel/${row.original.id}`)}>
  <UserCircle2 className="size-4 me-2" />
  مشاهده پروفایل
</DropdownMenuItem>
```

#### 2. در لیست پرسنل پیمان (`/dashboard/contracts/[id]/personnel/components/personnel-list.tsx`)
**مکان:** اضافه کردن `onRowClick` یا action menu

**گزینه 1: onRowClick**
```tsx
<DataGrid 
  table={table}
  onRowClick={(row) => router.push(`/dashboard/personnel/${row.id}`)}
  ...
/>
```

**گزینه 2: action menu**
```tsx
<DropdownMenuItem onClick={(e) => {
  e.stopPropagation()
  router.push(`/dashboard/personnel/${row.original.id}`)
}}>
  <UserCircle2 className="size-4 me-2" />
  مشاهده پروفایل
</DropdownMenuItem>
```

---

## 🎨 مرجع UI (Metronic)

### صفحات مشابه در Metronic
1. **Public Profile:**
   - `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/`
   - Hero section با آواتار و اطلاعات اصلی
   - Tabs برای بخش‌های مختلف

2. **User Management Detail:**
   - `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/`
   - Layout با tabs
   - کارت‌های اطلاعاتی

3. **Account Billing History:**
   - `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/billing/history/`
   - جدول تاریخچه با pagination
   - فیلترها

---

## 📊 مدل دیتابیس

### PayrollPersonnel
```prisma
model PayrollPersonnel {
  id            String          @id @default(cuid())
  firstName     String
  lastName      String
  nationalCode  String          @unique
  mobile        String?         @unique
  personnelCode String
  contractId    String
  joinDate      DateTime?
  leaveDate     DateTime?
  isActive      Boolean         @default(true)
  deletedAt     DateTime?
  createdAt     DateTime        @default(now())
  updatedAt     DateTime        @updatedAt
  
  contract      PayrollContract @relation(fields: [contractId], references: [id])
  payrollItems  PayrollItem[]
}
```

### PayrollItem
```prisma
model PayrollItem {
  id               String          @id @default(cuid())
  personnelId      String
  monthlyPayrollId String
  month            Int
  year             Int
  netPay           Float
  totalIncome      Float
  totalDeductions  Float
  createdAt        DateTime        @default(now())
  
  personnel        PayrollPersonnel @relation(fields: [personnelId], references: [id])
  monthlyPayroll   MonthlyPayroll   @relation(fields: [monthlyPayrollId], references: [id])
}
```

---

## 📝 چک‌لیست پیاده‌سازی

### Phase 1: API
- [ ] بررسی و تست API موجود: `GET /api/payroll-personnel/[id]`
- [ ] پیاده‌سازی یا بررسی API: `GET /api/payroll-items?personnelId=[id]`
- [ ] اضافه کردن pagination و filtering به API

### Phase 2: UI Components
- [ ] ایجاد `personnel-context.tsx` برای share کردن data
- [ ] ایجاد `personnel-hero.tsx` (header با اطلاعات اصلی)
- [ ] ایجاد `personnel-info-card.tsx` (کارت اطلاعات)
- [ ] ایجاد `payroll-items-table.tsx` (جدول فیش‌ها)

### Phase 3: Pages & Layout
- [ ] ایجاد `layout.tsx` با tabs
- [ ] ایجاد `page.tsx` (تب اطلاعات کلی)
- [ ] ایجاد `payroll-items/page.tsx` (تب فیش‌های حقوقی)

### Phase 4: Navigation
- [ ] اضافه کردن لینک در action menu لیست پرسنل
- [ ] اضافه کردن لینک یا onRowClick در لیست پرسنل پیمان
- [ ] تست navigation از صفحات مختلف

### Phase 5: Testing
- [ ] تست با پرسنل دارای فیش حقوقی
- [ ] تست با پرسنل بدون فیش حقوقی
- [ ] تست pagination و filtering
- [ ] تست responsive design
- [ ] TypeCheck و Lint

---

## 🎯 اولویت‌بندی

### Must Have (حداقل MVP)
1. صفحه اصلی با اطلاعات پرسنل
2. جدول تاریخچه فیش‌های حقوقی
3. لینک از لیست پرسنل به صفحه جزئیات

### Nice to Have
1. Tabs برای تفکیک بخش‌ها
2. فیلتر بر اساس ماه/سال
3. نمایش آمار و نمودار
4. تاریخچه تغییرات

### Future
1. امکان ویرایش inline
2. آپلود مدارک پرسنل
3. یادداشت‌ها و کامنت‌ها

---

## 📚 فایل‌های مرتبط

### فایل‌های موجود برای مرجع
- `apps/payroll/app/dashboard/personnel/page.tsx` — لیست پرسنل
- `apps/payroll/app/dashboard/contracts/[id]/personnel/components/personnel-list.tsx` — لیست پرسنل پیمان
- `apps/payroll/app/dashboard/payroll-items/[id]/page.tsx` — جزئیات فیش حقوقی
- `apps/payroll/app/portal/(protected)/payslips/page.tsx` — لیست فیش‌ها (portal)
- `apps/payroll/app/api/payroll-personnel/[id]/route.ts` — API جزئیات پرسنل

### Metronic References
- `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/`
- `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/`
- `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/billing/history/`

---

**یادآوری**: این صفحه برای مدیران (dashboard) است، نه پرسنل (portal). پرسنل از طریق `/portal/payslips` به فیش‌های خود دسترسی دارند.
