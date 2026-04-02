# فاز 5 — بخش 6: صفحات فرانت‌اند Payroll

## پیش‌نیاز
✅ فایل‌های PHASE_05_01 تا 03 کامل شده باشند

---

## ⚠️ نکات حیاتی فرانت‌اند payroll

### منبع اصلی: metronic در روت پروژه
payroll باید **از `metronic/` در روت پروژه** کپی کند — **نه** از `core/apps/etebar`.

دلیل: etebar نسخه سفارشی‌شده دارد و تغییرات آن با payroll همخوانی ندارد. منبع اصلی و تمیز همیشه `/home/saeed/projects/atlas-platform/metronic/` است.

### کامپوننت‌های UI — از `@atlas/ui` استفاده کن
`core/packages/ui` (package نام `@atlas/ui`) قبلاً راه‌اندازی شده و تمام کامپوننت‌های shadcn/metronic را export می‌کند.
- **payroll** باید از `@atlas/ui` import کند: `import { Button, Card, ... } from '@atlas/ui'`
- etebar همچنان از `@/components/ui/` local خود استفاده می‌کند — **دست نزن**

### Layout — از metronic root کپی می‌شود
layout کامل metronic (Demo1Layout + sidebar + header + footer + providers) از `/home/saeed/projects/atlas-platform/metronic/` به payroll کپی می‌شود و import‌های داخلی fix می‌شوند.

---

## تسک 6.0: بررسی `@atlas/ui` (پکیج اشتراکی UI)

`core/packages/ui/index.ts` قبلاً ساخته شده و تمام کامپوننت‌های shadcn/metronic را re-export می‌کند. بررسی کن که فایل‌های واقعی کامپوننت‌ها هم در `core/packages/ui/components/` وجود دارند:

```bash
ls core/packages/ui/components/ui/ 2>/dev/null | head -20
```

اگر پوشه خالی است یا وجود ندارد، کپی کن:

```bash
# از metronic root — منبع اصلی
cp -r /home/saeed/projects/atlas-platform/metronic/components/ui \
  core/packages/ui/components/ui

cp -r /home/saeed/projects/atlas-platform/metronic/components/common \
  core/packages/ui/components/common

cp -r /home/saeed/projects/atlas-platform/metronic/components/keenicons \
  core/packages/ui/components/keenicons 2>/dev/null || true
```

> ⚠️ فایل `core/packages/ui/index.ts` دست نزن — قبلاً صحیح نوشته شده.

**کامیت:**
```bash
git add core/packages/ui/
git commit -m "feat(ui): copy metronic components to shared @atlas/ui package"
```

---

## تسک 6.1: کپی Layout، Providers و Hooks از metronic root

**منبع: `/home/saeed/projects/atlas-platform/metronic/`** (نه etebar)

```bash
cd /home/saeed/projects/atlas-platform

# 1. Layout کامل demo1
mkdir -p core/apps/payroll/components/layouts/demo1
cp -r metronic/app/components/layouts/demo1/. \
  core/apps/payroll/components/layouts/demo1/

# 2. Hooks
mkdir -p core/apps/payroll/hooks
cp metronic/hooks/use-mobile.tsx core/apps/payroll/hooks/
cp metronic/hooks/use-menu.ts    core/apps/payroll/hooks/
cp metronic/hooks/use-scroll-position.ts core/apps/payroll/hooks/ 2>/dev/null || true
cp metronic/hooks/use-mounted.ts core/apps/payroll/hooks/ 2>/dev/null || true

# 3. Providers (settings-provider برای Demo1Layout لازم است)
mkdir -p core/apps/payroll/providers
cp metronic/providers/settings-provider.tsx core/apps/payroll/providers/
cp metronic/providers/theme-provider.tsx    core/apps/payroll/providers/ 2>/dev/null || true
cp metronic/providers/query-provider.tsx    core/apps/payroll/providers/ 2>/dev/null || true

# 4. Config (types و settings — بدون menu.config که app-specific است)
mkdir -p core/apps/payroll/config
cp metronic/config/types.ts          core/apps/payroll/config/
cp metronic/config/settings.config.ts core/apps/payroll/config/
cp metronic/config/general.config.ts  core/apps/payroll/config/ 2>/dev/null || true

# 5. lib/utils.ts
cp metronic/lib/utils.ts core/apps/payroll/lib/utils.ts 2>/dev/null || \
  echo "utils.ts ممکن است قبلاً وجود داشته باشد"
```

### fix کردن import‌های داخل فایل‌های کپی‌شده

فایل‌های کپی‌شده از metronic از `@/` استفاده می‌کنند که در payroll هم کار می‌کند (چون `tsconfig.json` payroll مسیر `@/` را به root پروژه map کرده). اما دو مورد نیاز به fix دارند:

**`core/apps/payroll/components/layouts/demo1/components/sidebar-menu.tsx`**
این فایل از `@/config/menu.config` و `@/components/ui/accordion-menu` و `@/components/ui/badge` import می‌کند. باید import‌های UI را به `@atlas/ui` تغییر دهی:

```tsx
// قبل:
import { AccordionMenu, ... } from '@/components/ui/accordion-menu';
import { Badge } from '@/components/ui/badge';
// بعد:
import { AccordionMenu, AccordionMenuClassNames, AccordionMenuGroup,
  AccordionMenuItem, AccordionMenuLabel, AccordionMenuSub,
  AccordionMenuSubContent, AccordionMenuSubTrigger } from '@atlas/ui';
import { Badge } from '@atlas/ui';
```

همچنین import منوی sidebar را به فایل config مخصوص payroll تغییر بده:
```tsx
// قبل:
import { MENU_SIDEBAR } from '@/config/menu.config';
import { MenuConfig, MenuItem } from '@/config/types';
// بعد:
import { MENU_SIDEBAR } from '@/config/menu.config';  // همان — فایل را در قدم بعد می‌سازیم
import type { MenuConfig, MenuItem } from '@/config/types';
```

**بقیه فایل‌های layout** (header.tsx, footer.tsx, sidebar.tsx, sidebar-header.tsx):
هر import از `@/components/ui/` را به `@atlas/ui` تغییر بده:
```bash
# پیدا کردن همه import از @/components/ui در layout
grep -r "from '@/components/ui/" core/apps/payroll/components/layouts/
```

### ایجاد `config/menu.config.tsx` مخصوص payroll

```tsx
// core/apps/payroll/config/menu.config.tsx
import { Users, Home, FileText, Upload, Files, Building2 } from 'lucide-react';
import type { MenuConfig } from './types';

export const MENU_SIDEBAR: MenuConfig = [
  { heading: 'داشبورد' },
  { title: 'خانه', path: '/dashboard', icon: Home },
  { heading: 'مدیریت' },
  {
    title: 'پیمان‌ها',
    path: '/dashboard/contracts',
    icon: Building2,
  },
  { title: 'پرسنل', path: '/dashboard/personnel', icon: Users },
  { heading: 'فیش حقوقی' },
  { title: 'آپلود تکی', path: '/dashboard/slips/upload', icon: Upload },
  { title: 'آپلود دسته‌ای', path: '/dashboard/slips/bulk-upload', icon: Files },
  { title: 'لیست فیش‌ها', path: '/dashboard/slips', icon: FileText },
];
```

> ⚠️ `MenuItem.icon` در metronic از نوع `LucideIcon` است (نه string) — مطمئن شو از `lucide-react` import می‌کنی.

### ایجاد `app/providers.tsx` payroll

Demo1Layout به `SettingsProvider` نیاز دارد. یک providers wrapper بساز:

```tsx
// core/apps/payroll/app/providers.tsx
'use client';
import { ReactNode } from 'react';
import { SessionProvider } from 'next-auth/react';
import { SettingsProvider } from '@/providers/settings-provider';
import { ThemeProvider } from '@/providers/theme-provider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider attribute="class" defaultTheme="light">
        <SettingsProvider>
          {children}
        </SettingsProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
```

### ویرایش `app/dashboard/layout.tsx`

```tsx
// core/apps/payroll/app/dashboard/layout.tsx
import { ReactNode } from 'react';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { Demo1Layout } from '@/components/layouts/demo1/layout';

export default async function Layout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');
  return <Demo1Layout>{children}</Demo1Layout>;
}
```

**کامیت:**
```bash
git add core/apps/payroll/components/ core/apps/payroll/hooks/ \
  core/apps/payroll/providers/ core/apps/payroll/config/ \
  core/apps/payroll/app/providers.tsx core/apps/payroll/app/dashboard/layout.tsx
git commit -m "feat(payroll): copy Demo1Layout + providers + hooks from metronic root"
```

---

**ایجاد `config/menu.ts` مخصوص payroll:**
```ts
export interface MenuItem {
  title?: string; path?: string; icon?: string
  badge?: string; badgeVariant?: "primary" | "success" | "warning" | "danger"
  children?: MenuItem[]; roles?: string[]
  separator?: boolean; heading?: string
}

export const sidebarMenu: MenuItem[] = [
  { heading: "داشبورد" },
  { title: "خانه", path: "/dashboard", icon: "home-2" },
  { heading: "مدیریت" },
  { title: "پیمان‌ها", path: "/dashboard/contracts", icon: "document", roles: ["SUPER_ADMIN","ADMIN"] },
  { title: "پرسنل", path: "/dashboard/personnel", icon: "people" },
  { heading: "فیش حقوقی" },
  { title: "آپلود تکی", path: "/dashboard/slips/upload", icon: "file-up" },
  { title: "آپلود دسته‌ای", path: "/dashboard/slips/bulk-upload", icon: "files" },
  { title: "لیست فیش‌ها", path: "/dashboard/slips", icon: "document" },
]
```

**ویرایش `app/dashboard/layout.tsx` — جایگزین با:**
```tsx
import { ReactNode } from 'react'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { DashboardLayout } from '@/components/layouts/dashboard-layout'

export default async function Layout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  return <DashboardLayout>{children}</DashboardLayout>
}
```

**کامیت:**
```bash
git add components/ hooks/ config/ lib/utils.ts app/dashboard/layout.tsx
git commit -m "feat(payroll): copy UI components, hooks, layout from etebar"
```

---

## تسک 6.2: صفحه Dashboard اصلی

**فایل:** `app/dashboard/page.tsx`
```tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@atlas/database'

export const metadata = { title: 'داشبورد' }

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  const [contractCount, personnelCount, payslipCount] = await Promise.all([
    prisma.payrollContract.count({ where: { isActive: true } }),
    prisma.payrollPersonnel.count({ where: { isActive: true } }),
    prisma.payslip.count(),
  ])

  return (
    <div className="container-fluid py-5">
      <h1 className="text-2xl font-bold mb-6">سامانه فیش حقوقی</h1>
      <p className="text-muted-foreground mb-8">خوش آمدید، {session?.user?.name}</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="text-3xl font-bold text-primary">{contractCount}</div>
          <div className="text-sm text-muted-foreground mt-1">پیمان فعال</div>
        </div>
        <div className="card p-5">
          <div className="text-3xl font-bold text-primary">{personnelCount}</div>
          <div className="text-sm text-muted-foreground mt-1">پرسنل فعال</div>
        </div>
        <div className="card p-5">
          <div className="text-3xl font-bold text-primary">{payslipCount}</div>
          <div className="text-sm text-muted-foreground mt-1">فیش ثبت شده</div>
        </div>
      </div>
    </div>
  )
}
```

**کامیت:** `feat(payroll): add dashboard stats page`

---

## تسک 6.3: صفحه لیست پیمان‌ها

**فایل:** `app/dashboard/contracts/page.tsx`
```tsx
'use client'
import { useEffect, useState } from 'react'

export default function ContractsPage() {
  const [contracts, setContracts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/payroll-contracts')
      .then(r => r.json())
      .then(d => { setContracts(d.data || []); setLoading(false) })
  }, [])

  if (loading) return <div className="p-6">در حال بارگذاری...</div>

  return (
    <div className="container-fluid py-5">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">پیمان‌ها</h2>
        <a href="/dashboard/contracts/new" className="btn btn-primary btn-sm">+ پیمان جدید</a>
      </div>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>نام پیمان</th><th>شهر</th><th>تعداد پرسنل</th><th>وضعیت</th><th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map(c => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.city}</td>
                <td>{c._count?.personnel ?? 0}</td>
                <td><span className={`badge badge-${c.isActive ? 'success' : 'secondary'}`}>{c.isActive ? 'فعال' : 'غیرفعال'}</span></td>
                <td><a href={`/dashboard/contracts/${c.id}`} className="btn btn-sm btn-light">جزئیات</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

**کامیت:** `feat(payroll): add contracts list page`

---

## تسک 6.4: صفحه لیست پرسنل

**فایل:** `app/dashboard/personnel/page.tsx`
```tsx
'use client'
import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Suspense } from 'react'

function PersonnelList() {
  const [personnel, setPersonnel] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const searchParams = useSearchParams()
  const router = useRouter()
  const search = searchParams.get('search') || ''

  useEffect(() => {
    const q = new URLSearchParams({ ...(search && { search }) }).toString()
    fetch(`/api/payroll-personnel?${q}`)
      .then(r => r.json())
      .then(d => { setPersonnel(d.data || []); setTotal(d.pagination?.total || 0); setLoading(false) })
  }, [search])

  return (
    <div className="container-fluid py-5">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">پرسنل ({total})</h2>
        <a href="/dashboard/personnel/new" className="btn btn-primary btn-sm">+ پرسنل جدید</a>
      </div>
      <div className="card mb-4 p-4">
        <input
          className="input input-bordered w-full max-w-sm"
          placeholder="جستجو (نام، کد ملی، کد پرسنلی)"
          defaultValue={search}
          onChange={e => {
            const v = e.target.value
            const p = new URLSearchParams(searchParams.toString())
            if (v) p.set('search', v); else p.delete('search')
            router.replace(`?${p}`)
          }}
        />
      </div>
      {loading ? <div>در حال بارگذاری...</div> : (
        <div className="card">
          <table className="table">
            <thead>
              <tr><th>نام</th><th>کد ملی</th><th>موبایل</th><th>پیمان</th><th>وضعیت</th><th>فیش‌ها</th></tr>
            </thead>
            <tbody>
              {personnel.map(p => (
                <tr key={p.id}>
                  <td>{p.firstName} {p.lastName}</td>
                  <td>{p.nationalCode}</td>
                  <td>{p.mobile}</td>
                  <td>{p.contract?.name}</td>
                  <td><span className={`badge badge-${p.isActive ? 'success' : 'secondary'}`}>{p.isActive ? 'فعال' : 'غیرفعال'}</span></td>
                  <td>{p._count?.payslips ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default function PersonnelPage() {
  return <Suspense fallback={<div>loading...</div>}><PersonnelList /></Suspense>
}
```

**کامیت:** `feat(payroll): add personnel list page`

---

## تسک 6.5: صفحه آپلود دسته‌ای

**فایل:** `app/dashboard/slips/bulk-upload/page.tsx`
```tsx
'use client'
import { useState, useEffect } from 'react'

export default function BulkUploadPage() {
  const [contracts, setContracts] = useState<any[]>([])
  const [contractId, setContractId] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState(new Date().getFullYear().toString())
  const [files, setFiles] = useState<FileList | null>(null)
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/payroll-contracts').then(r => r.json()).then(d => setContracts(d.data || []))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!files || files.length === 0) return
    setLoading(true)
    const fd = new FormData()
    fd.append('contractId', contractId)
    fd.append('month', month)
    fd.append('year', year)
    Array.from(files).forEach(f => fd.append('files', f))
    const res = await fetch('/api/payslips/bulk-upload', { method: 'POST', body: fd })
    const data = await res.json()
    setResult(data)
    setLoading(false)
  }

  return (
    <div className="container-fluid py-5 max-w-2xl">
      <h2 className="text-xl font-bold mb-6">آپلود دسته‌ای فیش</h2>
      <div className="card p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="label">پیمان</label>
            <select className="select select-bordered w-full" value={contractId} onChange={e => setContractId(e.target.value)} required>
              <option value="">انتخاب پیمان</option>
              {contracts.map(c => <option key={c.id} value={c.id}>{c.name} — {c.city}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">ماه (۱-۱۲)</label>
              <input className="input input-bordered w-full" type="number" min={1} max={12} value={month} onChange={e => setMonth(e.target.value)} required />
            </div>
            <div>
              <label className="label">سال</label>
              <input className="input input-bordered w-full" type="number" value={year} onChange={e => setYear(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="label">فایل‌ها (PDF یا تصویر)</label>
            <input type="file" multiple accept=".pdf,image/*" onChange={e => setFiles(e.target.files)} required className="file-input file-input-bordered w-full" />
            <p className="text-xs text-muted-foreground mt-1">نام فایل: {'{کدملی}'}.pdf یا {'{کدپرسنلی}'}.pdf</p>
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary">{loading ? 'در حال آپلود...' : 'آپلود'}</button>
        </form>

        {result && (
          <div className="mt-6">
            <h3 className="font-bold mb-3">نتیجه:</h3>
            <div className="grid grid-cols-4 gap-2 mb-4 text-center">
              <div className="bg-muted rounded p-3"><div className="text-2xl font-bold">{result.summary?.total}</div><div className="text-xs">کل</div></div>
              <div className="bg-green-50 rounded p-3"><div className="text-2xl font-bold text-green-600">{result.summary?.success}</div><div className="text-xs">موفق</div></div>
              <div className="bg-red-50 rounded p-3"><div className="text-2xl font-bold text-red-600">{result.summary?.failed}</div><div className="text-xs">ناموفق</div></div>
              <div className="bg-yellow-50 rounded p-3"><div className="text-2xl font-bold text-yellow-600">{result.summary?.unassigned}</div><div className="text-xs">تخصیص‌نیافته</div></div>
            </div>
            <div className="divide-y text-sm">
              {result.details?.map((d: any, i: number) => (
                <div key={i} className={`py-2 flex justify-between ${d.status === 'success' ? 'text-green-700' : d.status === 'failed' ? 'text-red-700' : 'text-yellow-700'}`}>
                  <span>{d.fileName}</span>
                  <span>{d.personnelName || d.message || d.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
```

**کامیت:** `feat(payroll): add bulk upload page with result display`

---

## تسک 6.6: پرتال پرسنل — Login با OTP

**فایل:** `app/portal/login/page.tsx`
```tsx
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function PortalLoginPage() {
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile')
  const [mobile, setMobile] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function sendOTP(e: React.FormEvent) {
    e.preventDefault(); setError(''); setLoading(true)
    const res = await fetch('/api/auth/otp/send', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) { setError(data.error); return }
    setStep('otp')
  }

  async function verifyOTP(e: React.FormEvent) {
    e.preventDefault(); setError(''); setLoading(true)
    const res = await fetch('/api/auth/otp/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile, code }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) { setError(data.error); return }
    router.push('/portal/payslips')
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="card w-full max-w-sm p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center mx-auto mb-3">
            <span className="text-primary-foreground font-bold text-xl">ف</span>
          </div>
          <h1 className="text-xl font-bold">پرتال پرسنل</h1>
          <p className="text-sm text-muted-foreground">مشاهده فیش حقوقی</p>
        </div>
        {error && <div className="mb-4 p-3 rounded bg-destructive/10 text-destructive text-sm text-center">{error}</div>}
        {step === 'mobile' ? (
          <form onSubmit={sendOTP} className="flex flex-col gap-4">
            <div>
              <label className="text-sm font-medium">شماره موبایل</label>
              <input type="tel" className="input input-bordered w-full mt-1" placeholder="09xxxxxxxxx" value={mobile} onChange={e => setMobile(e.target.value)} required />
            </div>
            <button type="submit" disabled={loading} className="btn btn-primary w-full">{loading ? '...' : 'ارسال کد'}</button>
          </form>
        ) : (
          <form onSubmit={verifyOTP} className="flex flex-col gap-4">
            <p className="text-sm text-center text-muted-foreground">کد ارسال‌شده به {mobile} را وارد کنید</p>
            <input type="text" className="input input-bordered w-full text-center text-2xl tracking-widest" maxLength={6} placeholder="------" value={code} onChange={e => setCode(e.target.value)} required />
            <button type="submit" disabled={loading} className="btn btn-primary w-full">{loading ? '...' : 'ورود'}</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep('mobile')}>تغییر شماره</button>
          </form>
        )}
      </div>
    </div>
  )
}
```

**کامیت:** `feat(payroll): add personnel portal OTP login page`

---

## تسک 6.7: پرتال پرسنل — لیست فیش‌ها

**فایل:** `app/portal/payslips/page.tsx`
```tsx
'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

const MONTHS = ['','فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند']

export default function MyPayslipsPage() {
  const [payslips, setPayslips] = useState<any[]>([])
  const [year, setYear] = useState(new Date().getFullYear())
  const [loading, setLoading] = useState(true)
  const [notAuth, setNotAuth] = useState(false)
  const router = useRouter()

  useEffect(() => {
    setLoading(true)
    fetch(`/api/portal/my-payslips?year=${year}`)
      .then(r => { if (r.status === 401) { setNotAuth(true); return null } return r.json() })
      .then(d => { if (d) setPayslips(d.data || []); setLoading(false) })
  }, [year])

  if (notAuth) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="mb-4">لطفاً ابتدا وارد شوید</p>
          <a href="/portal/login" className="btn btn-primary">ورود</a>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto py-8 px-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-bold">فیش‌های حقوقی من</h1>
        <select className="select select-bordered select-sm" value={year} onChange={e => setYear(Number(e.target.value))}>
          {[2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      {loading ? <div className="text-center py-10">در حال بارگذاری...</div> : payslips.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">فیشی برای این سال ثبت نشده است</div>
      ) : (
        <div className="flex flex-col gap-3">
          {payslips.map(p => (
            <div key={p.id} className="card p-4 flex justify-between items-center">
              <div>
                <div className="font-medium">{MONTHS[p.month]} {p.year}</div>
                <div className="text-xs text-muted-foreground">{p.fileType.toUpperCase()}</div>
              </div>
              <a href={`/api/portal/payslip/${p.id}/download`} className="btn btn-sm btn-outline">دانلود</a>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
```

**کامیت:** `feat(payroll): add personnel portal payslips page`

---

## خلاصه کل فاز 5

| فایل | تسک |
|------|-----|
| PHASE_05_01 | Schema (PayrollContract, PayrollPersonnel, Payslip, OTP) + Types |
| PHASE_05_02 | API پیمان‌ها (`/api/payroll-contracts`) + API پرسنل (`/api/payroll-personnel`) |
| PHASE_05_03 | آپلود فیش (`/api/payslips`) + OTP (`/api/auth/otp`) + پرتال API |
| PHASE_05_04 | صفحات فرانت‌اند (dashboard، contracts، personnel، bulk-upload، portal) |

## نکات نهایی برای agent بعدی

1. **مدل‌ها**: `PayrollContract` و `PayrollPersonnel` (پیشوند Payroll) — نه `Contract`/`Personnel`
2. **Role**: `FINANCIAL_MANAGER` وجود ندارد — از `ORGANIZATION_ADMIN` استفاده کن
3. **params در route handler**: باید `await params` شود (Next.js 15+)
4. **getServerSession**: همیشه با `authOptions` صدا بزن
5. **UI components**: از `@atlas/ui` import کن — نه از `@/components/ui/` (آن مال etebar است)
6. **Layout source**: از `metronic/` در روت پروژه کپی کن — نه از `core/apps/etebar/`
7. **MenuItem.icon**: از نوع `LucideIcon` است — از `lucide-react` import کن (نه string)
8. **SettingsProvider**: Demo1Layout به این provider وابسته است — در `app/providers.tsx` wrap کن
9. **Upload dir**: متغیر `UPLOAD_DIR` در `.env` یا docker-compose تنظیم شود
10. **OTP در production**: باید SMS provider واقعی جایگزین `console.log` شود

---

## ✅ وضعیت اجرا — آخرین چت (فاز 5 کامل)

### ✅ تسک‌های انجام‌شده (commit شده)

| تسک | کامیت |
|-----|-------|
| PHASE_05_01: مدل‌های Prisma (PayrollContract, PayrollPersonnel, Payslip, OTP) | `860cd65` |
| PHASE_05_01: Types در @atlas/types | `2613af9` |
| PHASE_05_02: API پیمان‌ها (CRUD) | `ff1f769` |
| PHASE_05_02: API پرسنل (CRUD + search + pagination) | `3e9a680` |
| PHASE_05_03: lib/upload.ts | `15ffa1f` |
| PHASE_05_03: lib/auth-personnel.ts (JWT برای پرسنل) | `e76e8fe` |
| PHASE_05_03: API آپلود تکی و دسته‌ای فیش | `d84b96a` |
| PHASE_05_03: API OTP send + verify | `5117bbb` |
| PHASE_05_03: API پرتال پرسنل (my-payslips, download) | `8c859e7` |
| PHASE_05_04: کپی Demo1Layout + hooks + providers + config از metronic root | `df51357` |
| PHASE_05_04: صفحه dashboard (با stats از DB) | `96c419e` |
| PHASE_05_04: صفحه contracts list | `e06037c` |
| PHASE_05_04: صفحه personnel list + search | `2d5a600` |
| PHASE_05_04: صفحه slips list + bulk-upload | `023316d` |
| PHASE_05_04: پرتال پرسنل (OTP login + payslips) | `b657523` |

---

## ✅ کارهای انجام‌شده در چت بعدی (commit: 941e3eb)

### مشکل اصلی: header.tsx به partials وابسته است که نیاز به fix دارند

#### وضعیت stash
فایل‌های کپی‌شده در stash هستند (`git stash pop` اول اجرا شود):
```bash
git stash pop
```

#### مشکلات به‌ترتیب اولویت:

**1. `react-i18next` در `i18n-provider.tsx` — install نشده**

`user-dropdown-menu.tsx` → `i18n-provider.tsx` → `react-i18next` (not found)

راه‌حل: کپی کردن react-i18next و i18next از package‌های موجود etebar به root:
```bash
# بررسی اینکه آیا در etebar نصبه
ls /home/saeed/projects/atlas-platform/node_modules/react-i18next 2>/dev/null || echo "NOT FOUND"
ls /home/saeed/projects/atlas-platform/core/apps/etebar/node_modules/react-i18next 2>/dev/null || echo "NOT FOUND"
```
اگر نصب نیست → باید `pnpm add react-i18next i18next i18next-browser-languagedetector` در root اجرا شود.

**2. `StoreClientTopbar` در `header.tsx` — وجود ندارد در payroll**

در `core/apps/payroll/components/layouts/demo1/components/header.tsx` این import وجود دارد:
```ts
import { StoreClientTopbar } from '@/app/(protected)/store-client/components/common/topbar';
```
و این شرط در JSX:
```tsx
{pathname.startsWith('/store-client') ? (
  <StoreClientTopbar />
) : ( ... )}
```

راه‌حل: حذف این import و جایگزینی شرط با مستقیم render کردن topbar اصلی:
```ts
// حذف import StoreClientTopbar
// در JSX تغییر:
// از:
{pathname.startsWith('/store-client') ? (<StoreClientTopbar />) : (<> ... </>)}
// به:
<> ... </>
```

**3. `@/components/ui/` در فایل‌های partials کپی‌شده — تبدیل به `@atlas/ui`**

بعد از `git stash pop`، تمام فایل‌های در `core/apps/payroll/partials/` هنوز نیاز به تبدیل دارند:
```bash
find core/apps/payroll/partials -name "*.tsx" -o -name "*.ts" | \
  xargs grep -l "from '@/components/ui/" | \
  xargs sed -i "s|from '@/components/ui/[^']*'|from '@atlas/ui'|g"
```
⚠️ این دستور فقط برای named import های تک‌خطی کار می‌کند. Multi-line imports قبلاً fix شده‌اند.

**4. سایر imports مشکل‌دار در partials**
بعد از fix مرحله 3، باید لاگ container را مجدد چک کرد:
```bash
docker compose logs payroll-app --tail=30 | grep "Can't resolve"
```

**5. `@/app/components/partials/mega-menu/mega-menu-sub-apps`**
این فایل در partials/mega-menu import می‌شود اما مسیر اشتباه است:
```bash
# پیدا کردن فایل در metronic
find /home/saeed/projects/atlas-platform/metronic -name "mega-menu-sub-apps*"
# کپی به payroll
cp [path] core/apps/payroll/partials/mega-menu/
```

**6. commit نهایی بعد از fix همه خطاها**
```bash
git add core/apps/payroll/
git commit -m "feat(payroll): fix all layout imports and copy missing partials from metronic"
```

---

## نکات مهم برای agent بعدی

1. **اول `git stash pop` بزن** — فایل‌های کپی‌شده در stash هستند
2. **منبع همیشه `/home/saeed/projects/atlas-platform/metronic/`** — نه etebar app
3. **`react-i18next` را install کن** اگر در node_modules root نیست
4. **هدف نهایی**: `docker compose logs payroll-app` هیچ `Can't resolve` نداشته باشد
5. **تست**: بعد از fix، آدرس `http://localhost:3003/dashboard` باید لود شود

---

## ✅ کارهای انجام‌شده در سشن سوم

### مشکلات رفع‌شده:

1. **✅ `createContext` باگ** — `'use client'` به `core/packages/ui/components/ui/data-grid-table-dnd-rows.tsx` اضافه شد (خط 1)

2. **✅ بازنویسی صفحات با UI کامل**:
   - `app/dashboard/page.tsx` — KPI کارت‌ها + آخرین فیش‌ها + پیمان‌های فعال (دو ستون)
   - `app/dashboard/contracts/page.tsx` — DataGrid + DropdownMenu actions (فعال/غیرفعال)
   - `app/dashboard/personnel/page.tsx` — DataGrid + avatar initials + DropdownMenu
   - `app/dashboard/slips/page.tsx` — DataGrid + فیلتر ماه/سال
   - `app/dashboard/slips/bulk-upload/page.tsx` — بازنویسی کامل با drag & drop zone + نتیجه جزئی

3. **✅ بهبود Sidebar**:
   - `components/layouts/sidebar/sidebar.tsx` — لوگو با آیکون FileText + class `dark`

### وضعیت فعلی:
- `docker compose logs payroll-app` بدون خطا — فقط `⚠ Fast Refresh had to perform a full reload` گاهی
- `http://localhost:3003/dashboard` کار می‌کند
- همه صفحات با DataGrid metronic pattern پیاده‌سازی شده‌اند

### باقی‌مانده:
- صفحه ایجاد پیمان جدید (`/dashboard/contracts/new`) — پیاده‌سازی نشده
- صفحه ایجاد پرسنل جدید (`/dashboard/personnel/new`) — پیاده‌سازی نشده
- پرتال پرسنل (`/portal/login`, `/portal/payslips`) — UI بررسی نشده
