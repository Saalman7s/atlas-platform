حله! پس برای بخش 6 (فرانت‌اند) به جای نوشتن کد از صفر، از کامپوننت‌ها و صفحات موجود Metronic استفاده می‌کنیم.

اول بذار فایل `metronic-tree.txt` رو بررسی کنم تا ببینم چه صفحات و کامپوننت‌هایی داریم که می‌تونیم استفاده کنیم:
عالی! حالا بذار صفحات list/form و dashboard رو هم پیدا کنم:
عالی! حالا با این اطلاعات کامل از Metronic، بخش 6 فاز 5 رو آماده می‌کنم که **به جای نوشتن کد از صفر، از کامپوننت‌ها و صفحات موجود Metronic استفاده کنه**:

---

## بخش 6: صفحات فرانت‌اند با استفاده از Metronic Components

> **رویکرد:** به جای نوشتن کد از صفر، کامپوننت‌ها و صفحات موجود Metronic را کپی و تطبیق می‌دهیم.

---

### تسک 6.1: کپی Layout و ساختار پایه از Metronic

**هدف:** استفاده از layout موجود Metronic برای داشبورد payroll

**منبع Metronic:**
- `app/components/layouts/demo1/` (برای مدیر مالی و ادمین)
- `app/components/layouts/demo2/` (برای پرتال پرسنل)

**دستورات اجرا:**

```bash
cd core/apps/payroll

# کپی shared components از etebar (که قبلاً از metronic کپی شده)
mkdir -p components/layouts
cp -r ../etebar/components/layouts/demo1 components/layouts/
cp -r ../etebar/components/layouts/demo2 components/layouts/

# کپی کامپوننت‌های مشترک UI
mkdir -p components/ui
cp -r ../etebar/components/ui/* components/ui/ 2>/dev/null || true
```

**چک‌لیست:**
- [ ] Layout demo1 کپی شد (برای داشبورد مدیریتی)
- [ ] Layout demo2 کپی شد (برای پرتال پرسنل)
- [ ] کامپوننت‌های UI مشترک کپی شدند

**کامیت:**
```bash
git add components/layouts components/ui
git commit -m "feat(payroll): copy Metronic layouts and UI components"
```

**گزارش:**
✅ تسک 6.1: کپی Layout از Metronic
💾 کامیت: feat(payroll): copy Metronic layouts and UI components
⏭️ تسک بعدی: صفحه لیست پیمان‌ها


---

### تسک 6.2: صفحه لیست پیمان‌ها (Contracts List)

**هدف:** استفاده از الگوی `user-management/users` برای لیست پیمان‌ها

**منبع Metronic:**
- `app/(dashboard)/user-management/users/components/user-list.tsx`
- `app/(dashboard)/user-management/users/components/user-add-dialog.tsx`
- `components/data-grid/data-grid-table.tsx`

**دستورات اجرا:**

```bash
# کپی الگوی user-list به عنوان contract-list
mkdir -p app/dashboard/contracts/components

# فرض: فایل‌های metronic در ../../metronic یا در etebar موجود است
# اگر در etebar نیست، از metronic اصلی کپی کن
METRONIC_SRC="../etebar/app/dashboard/user-management"

# اگر در etebar نیست، از metronic root
if [ ! -d "$METRONIC_SRC" ]; thenMETRONIC_SRC="../../metronic/app/(dashboard)/user-management"
fi

# کپی user-list.tsx و تبدیل به contract-list.tsx
cp $METRONIC_SRC/users/components/user-list.tsx app/dashboard/contracts/components/contract-list.tsx

# کپی user-add-dialog.tsx و تبدیل به contract-add-dialog.tsx
cp $METRONIC_SRC/users/components/user-add-dialog.tsx app/dashboard/contracts/components/contract-add-dialog.tsx

# کپی data-grid components اگر نیست
mkdir -p components/data-grid
cp -r ../etebar/components/data-grid/* components/data-grid/ 2>/dev/null || true
```

**ویرایش فایل `app/dashboard/contracts/components/contract-list.tsx`:**

```bash
# جایگزینی نام‌ها
sed -i '' 's/user/contract/g' app/dashboard/contracts/components/contract-list.tsx
sed -i '' 's/User/Contract/g' app/dashboard/contracts/components/contract-list.tsx
sed -i '' "s/'\/api\/users'/'\/api\/contracts'/g" app/dashboard/contracts/components/contract-list.tsx
```

**ایجاد صفحه اصلی `app/dashboard/contracts/page.tsx`:**

```typescript
import { ContractList } from './components/contract-list'

export default function ContractsPage() {
  return (
    <div className="container-fluid">
      <div className="d-flex flex-wrap flex-stack mb-6">
        <h3 className="fw-bold my-2">مدیریت پیمان‌ها</h3></div>
      <ContractList />
    </div>
  )
}
```

**چک‌لیست:**
- [ ] الگوی user-list کپی و به contract-list تبدیل شد
- [ ] الگوی user-add-dialog کپی و به contract-add-dialog تبدیل شد
- [ ] data-grid components کپی شدند
- [ ] صفحه اصلی contracts ایجاد شد

**کامیت:**
```bash
git add app/dashboard/contracts components/data-grid
git commit -m "feat(payroll): add contracts list page using Metronic pattern"
```

**گزارش:**
✅ تسک 6.2: صفحه لیست پیمان‌ها با الگوی Metronic
💾 کامیت: feat(payroll): add contracts list page using Metronic pattern
⏭️ تسک بعدی: صفحه لیست پرسنل


---

### تسک 6.3: صفحه لیست پرسنل (Personnel List)

**هدف:** استفاده مجدد از همان الگوی user-management برای پرسنل

**دستورات اجرا:**

```bash
mkdir -p app/dashboard/personnel/components

# کپی مستقیم از همان منبع
cp $METRONIC_SRC/users/components/user-list.tsx app/dashboard/personnel/components/personnel-list.tsx
cp $METRONIC_SRC/users/components/user-add-dialog.tsx app/dashboard/personnel/components/personnel-add-dialog.tsx

# جایگزینی نام‌ها
sed -i '' 's/user/personnel/g' app/dashboard/personnel/components/personnel-list.tsx
sed -i '' 's/User/Personnel/g' app/dashboard/personnel/components/personnel-list.tsx
sed -i '' "s/'\/api\/users'/'\/api\/personnel'/g" app/dashboard/personnel/components/personnel-list.tsx

sed -i '' 's/user/personnel/g' app/dashboard/personnel/components/personnel-add-dialog.tsx
sed -i '' 's/User/Personnel/g' app/dashboard/personnel/components/personnel-add-dialog.tsx
```

**ایجاد صفحه `app/dashboard/personnel/page.tsx`:**

```typescript
import { PersonnelList } from './components/personnel-list'

export default function PersonnelPage() {
  return (
    <div className="container-fluid">
      <div className="d-flex flex-wrap flex-stack mb-6">
        <h3 className="fw-bold my-2">مدیریت پرسنل</h3>
      </div>
      <PersonnelList />
    </div>
  )
}
```

**کامیت:**
```bash
git add app/dashboard/personnel
git commit -m "feat(payroll): add personnel list page using Metronic pattern"
```

**گزارش:**
✅ تسک 6.3: صفحه لیست پرسنل با الگوی Metronic
💾 کامیت: feat(payroll): add personnel list page using Metronic pattern
⏭️ تسک بعدی: صفحه آپلود فیش تکی


---

### تسک 6.4: صفحه آپلود فیش تکی (Single Upload)

**هدف:** استفاده از `file-upload.tsx` و `use-file-upload.ts` موجود در Metronic

**منبع Metronic:**
- `components/file-upload.tsx`
- `hooks/use-file-upload.ts`
- `app/(dashboard)/.../files-upload.tsx` (به عنوان الگوی صفحه)

**دستورات اجرا:**

```bash
# کپی کامپوننت file-upload
mkdir -p components/file-upload
cp ../../metronic/components/file-upload.tsx components/file-upload/
cp ../../metronic/hooks/use-file-upload.ts hooks/ 2>/dev/null || mkdir -p hooks && cp ../../metronic/hooks/use-file-upload.ts hooks/

# ایجاد صفحه آپلود تکی
mkdir -p app/dashboard/payslips/upload
```

**ایجاد `app/dashboard/payslips/upload/page.tsx`:**

```typescript
'use client'

import { useState } from 'react'
import { FileUpload } from '@/components/file-upload'
import { useFileUpload } from '@/hooks/use-file-upload'

export default function PayslipUploadPage() {
  const [personnelId, setPersonnelId] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')
  const { uploadFile, isUploading } = useFileUpload()

  const handleUpload = async (file: File) => {
    if (!personnelId || !month || !year) {
      alert('لطفاً تمام فیلدها را پر کنید')
      return
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('personnelId', personnelId)
    formData.append('month', month)
    formData.append('year', year)

    await uploadFile('/api/payslips/upload', formData)
  }

  return (
    <div className="container-fluid">
      <h3 className="fw-bold mb-6">آپلود فیش حقوقی تکی</h3>
      
      <div className="card">
        <div className="card-body">
          {/* فرم انتخاب پرسنل و ماه/سال */}
          <div className="row mb-6">
            <div className="col-md-4">
              <label className="form-label">پرسنل</label>
              <select 
                className="form-select"
                value={personnelId}
                onChange={(e) => setPersonnelId(e.target.value)}
              >
                <option value="">انتخاب کنید</option>
                {/* TODO: لیست پرسنل از API */}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">ماه</label>
              <input 
                type="number" 
                className="form-control"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                min="1" 
                max="12"
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">سال</label>
              <input 
                type="number" 
                className="form-control"
                value={year}
                onChange={(e) => setYear(e.target.value)}/>
            </div>
          </div>

          <FileUpload 
            onUpload={handleUpload}
            accept="image/*,application/pdf"
            disabled={isUploading}
          />
        </div>
      </div>
    </div>
  )
}
```

**کامیت:**
```bash
git add app/dashboard/payslips/upload components/file-upload hooks/use-file-upload.ts
git commit -m "feat(payroll): add single payslip upload page using Metronic file-upload"
```

**گزارش:**
✅ تسک 6.4: صفحه آپلود فیش تکی با کامپوننت Metronic
💾 کامیت: feat(payroll): add single payslip upload page using Metronic file-upload
⏭️ تسک بعدی: صفحه آپلود دسته‌ای


---

### تسک 6.5: صفحه آپلود دسته‌ای (Bulk Upload)

**هدف:** استفاده از `media-uploads.tsx` و `recent-uploads.tsx` برای آپلود دسته‌ای

**منبع Metronic:**
- `components/media-uploads.tsx`
- `components/recent-uploads.tsx`

**دستورات اجرا:**

```bash
# کپی کامپوننت‌های مربوط به bulk upload
cp ../../metronic/components/media-uploads.tsx components/
cp ../../metronic/components/recent-uploads.tsx components/

mkdir -p app/dashboard/payslips/bulk-upload
```

**ایجاد `app/dashboard/payslips/bulk-upload/page.tsx`:**

```typescript
'use client'

import { useState } from 'react'
import { MediaUploads } from '@/components/media-uploads'
import { RecentUploads } from '@/components/recent-uploads'

export default function BulkUploadPage() {
  const [uploadResults, setUploadResults] = useState([])

  const handleBulkUpload = async (files: File[]) => {
    const formData = new FormData()
    files.forEach(file => formData.append('files', file))

    const res = await fetch('/api/payslips/bulk-upload', {
      method: 'POST',
      body: formData,
    })

    const data = await res.json()
    setUploadResults(data.results)
  }

  return (
    <div className="container-fluid">
      <h3 className="fw-bold mb-6">آپلود دسته‌ای فیش حقوقی</h3>
      
      <div className="row">
        <div className="col-lg-8">
          <MediaUploads 
            onUpload={handleBulkUpload}
            accept="image/*,application/pdf"
            multiple/>
        </div>
        
        <div className="col-lg-4">
          <RecentUploads results={uploadResults} />
        </div>
      </div>
    </div>
  )
}
```

**کامیت:**
```bash
git add app/dashboard/payslips/bulk-upload components/media-uploads.tsx components/recent-uploads.tsx
git commit -m "feat(payroll): add bulk payslip upload page using Metronic components"
```

**گزارش:**
✅ تسک 6.5: صفحه آپلود دسته‌ای با کامپوننت‌های Metronic
💾 کامیت: feat(payroll): add bulk payslip upload page using Metronic components
⏭️ تسک بعدی: پرتال پرسنل


---

### تسک 6.6: پرتال پرسنل (Personnel Portal)

**هدف:** استفاده از layout ساده‌تر (demo2) برای پرتال پرسنل

**دستورات اجرا:**

```bash
mkdir -p app/portal/layout.tsx
mkdir -p app/portal/my-payslips
```

**ایجاد `app/portal/layout.tsx`:**

```typescript
import { Demo2Layout } from '@/components/layouts/demo2/layout'

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <Demo2Layout>{children}</Demo2Layout>
}
```

**ایجاد `app/portal/my-payslips/page.tsx`:**

```typescript
'use client'

import { useEffect, useState } from 'react'
import { DataGridTable } from '@/components/data-grid/data-grid-table'

export default function MyPayslipsPage() {
  const [payslips, setPayslips] = useState([])
  const [year, setYear] = useState(new Date().getFullYear())

  useEffect(() => {
    fetch(`/api/personnel/my-payslips?year=${year}`)
      .then(res => res.json())
      .then(data => setPayslips(data.payslips))
  }, [year])

  const columns = [
    { key: 'month', label: 'ماه' },
    { key: 'year', label: 'سال' },
    { key: 'fileType', label: 'نوع فایل' },
    { 
      key: 'actions', 
      label: 'عملیات',
      render: (row) => (
        <a 
          href={`/api/personnel/payslip/${row.id}/download`}
          className="btn btn-sm btn-primary"
        >
          دانلود
        </a>
      )
    },
  ]

  return (
    <div className="container-fluid">
      <h3 className="fw-bold mb-6">فیش‌های حقوقی من</h3>
      
      <div className="card">
        <div className="card-header">
          <select 
            className="form-select w-auto"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {[2024, 2025, 2026].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
        <div className="card-body">
          <DataGridTable 
            data={payslips}
            columns={columns}
          />
        </div>
      </div>
    </div>
  )
}
```

**کامیت:**
```bash
git add app/portal
git commit -m "feat(payroll): add personnel portal using Metronic demo2 layout"
```

**گزارش:**
✅ تسک 6.6: پرتال پرسنل با layout ساده Metronic
💾 کامیت: feat(payroll): add personnel portal using Metronic demo2 layout
⏭️ تسک بعدی: صفحه login پرسنل


---

### تسک 6.7: صفحه Login پرسنل با OTP

**هدف:** استفاده از الگوی `(auth)/signin` برای login با OTP

**منبع Metronic:**
- `app/(auth)/signin/page.tsx`
- `app/(auth)/signin/components/signin-form.tsx`

**دستورات اجرا:**

```bash
mkdir -p app/portal-login/components

# کپی الگوی signin
cp ../../metronic/app/\(auth\)/signin/page.tsx app/portal-login/page.tsx
cp ../../metronic/app/\(auth\)/signin/components/signin-form.tsx app/portal-login/components/otp-login-form.tsx
```

**ویرایش `app/portal-login/components/otp-login-form.tsx`:**

```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function OTPLoginForm() {
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile')
  const [mobile, setMobile] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const res = await fetch('/api/auth/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile }),
    })

    if (res.ok) {
      setStep('otp')
    }
    setLoading(false)
  }

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const res = await fetch('/api/auth/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile, code: otp }),
    })

    if (res.ok) {
      router.push('/portal/my-payslips')
    }
    setLoading(false)
  }

  return (
    <div className="card">
      <div className="card-body">
        {step === 'mobile' ? (
          <form onSubmit={handleSendOTP}>
            <h3 className="mb-6">ورود پرسنل</h3>
            <div className="mb-4">
              <label className="form-label">شماره موبایل</label>
              <input
                type="tel"
                className="form-control"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="09xxxxxxxxx"
                required
              />
            </div>
            <button 
              type="submit" 
              className="btn btn-primary w-100"
              disabled={loading}
            >
              {loading ? 'در حال ارسال...' : 'ارسال کد تأیید'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOTP}>
            <h3 className="mb-6">تأیید کد</h3>
            <p className="text-muted mb-4">
              کد ارسال شده به {mobile} را وارد کنید
            </p>
            <div className="mb-4">
              <label className="form-label">کد تأیید</label>
              <input
                type="text"
                className="form-control"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                required
              />
            </div>
            <button 
              type="submit" 
              className="btn btn-primary w-100"
              disabled={loading}
            >
              {loading ? 'در حال بررسی...' : 'ورود'}
            </button><button
              type="button"
              className="btn btn-link w-100 mt-2"
              onClick={() => setStep('mobile')}
            >
              تغییر شماره موبایل
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
```

**ویرایش `app/portal-login/page.tsx`:**

```typescript
import { OTPLoginForm } from './components/otp-login-form'

export default function PortalLoginPage() {
  return (
    <div className="d-flex flex-column flex-root">
      <div className="d-flex flex-column flex-center flex-column-fluid">
        <div className="w-lg-500px p-10">
          <OTPLoginForm />
        </div>
      </div>
    </div>
  )
}
```

**کامیت:**
```bash
git add app/portal-login
git commit -m "feat(payroll): add personnel OTP login page using Metronic auth pattern"
```

**گزارش:**
✅ تسک 6.7: صفحه login پرسنل با OTP (الگوی Metronic)
💾 کامیت: feat(payroll): add personnel OTP login page using Metronic auth pattern
✅ بخش 6 کامل شد


---

## خلاصه بخش 6

تمام صفحات فرانت‌اند با استفاده از کامپوننت‌ها و الگوهای موجود Metronic پیاده‌سازی شدند:

✅ Layout (demo1 برای مدیریت، demo2 برای پرتال)  
✅ لیست پیمان‌ها (الگوی user-list)  
✅ لیست پرسنل (الگوی user-list)  
✅ آپلود تکی (file-upload component)  
✅ آپلود دسته‌ای (media-uploads + recent-uploads)  
✅ پرتال پرسنل (demo2 layout + data-grid)  
✅ Login پرسنل با OTP (الگوی signin)

آیا ادامه بدهم با بخش 7 (تست و مستندسازی نهایی)؟