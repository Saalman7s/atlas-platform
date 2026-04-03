# فاز 4 — بخش 1: Dashboard Layout و Auth

## گزارش اجرایی واقعی فاز 4.1 (Done)

### ✅ موارد پیاده‌سازی‌شده
- wiring احراز هویت `NextAuth` در `apps/ai-print/lib/auth.ts` و `apps/ai-print/app/api/auth/[...nextauth]/route.ts` نهایی شد.
- صفحه root از حالت placeholder خارج شد و بر اساس session به `/dashboard` یا `/login` redirect می‌کند: `apps/ai-print/app/page.tsx`.
- صفحه login واقعی با فرم credentials (`identifier`, `password`) و مدیریت خطا پیاده‌سازی شد:
  - `apps/ai-print/app/login/page.tsx`
  - `apps/ai-print/components/auth/login-form.tsx`
- guard سمت dashboard با session-check در layout اضافه شد:
  - `apps/ai-print/app/dashboard/layout.tsx`
- shell اصلی dashboard با ساختار sidebar/header/mobile-nav و دکمه خروج پیاده‌سازی شد:
  - `apps/ai-print/components/layouts/app-shell.tsx`
  - `apps/ai-print/components/layouts/sign-out-button.tsx`

### ✅ هم‌راستاسازی با پلتفرم موجود
- ساختار layout با الهام از اپ‌های زنده (`apps/payroll`, `apps/etebar`) پیاده‌سازی شده و از الگوی shell ثابت + محتوای route-based استفاده می‌کند.
- سبک UI با Metronic/Tailwind stack موجود حفظ شده و `globals.css` مسیرهای صحیح vendor را دریافت کرد.

### ⚠️ وضعیت اعتبارسنجی
- compile اپ `ai-print` از نظر کدهای جدید موفق است، اما build/typecheck پروژه در حال حاضر به دلیل ناسازگاری قبلی در `packages/core/auth` و `@atlas/database` fail می‌شود (خارج از scope فاز 4).

## گزارش واقعی فازهای قبلی (برای شروع دقیق فاز ۴)

### ✅ وضعیت واقعی فاز 1 تا 3
- ساختار نهایی monorepo با مسیرهای `apps/*`, `packages/core/*`, `packages/ai-print/*`, `services/ai-print-api` تثبیت شده است.
- API فاز 2/3 روی `4010` پایدار اجرا می‌شود و مسیرهای health/pricing/dashboard با توکن پیش‌فرض پاس می‌شوند.
- Worker فاز 3 به‌صورت in-process داخل `ai-print-api` فعال است و BullMQ روی Redis مشترک با prefix `aipp:` ایزوله شده است.
- فلوی واقعی E2E پاس شده: `upload → order → process → preview_ready → release(print_ready)`.

### ⚠️ اصلاح‌های مهم که در فاز ۴ باید رعایت شوند
- مسیرهای عمومی سفارشات فقط از `WpOrdersController` ارائه می‌شوند: `api/v1/orders/*`.
- `OrdersController` برای جلوگیری از تداخل route روی مسیر داخلی منتقل شده: `api/v1/internal/orders`.
- در `docker-compose.yml` برای `ai-print-api` متغیر `QUEUE_PREFIX=aipp` باید حفظ شود.
- Redis برای پایداری queue روی `noeviction` تنظیم شده؛ به `allkeys-lru` برنگردد.
- در inline script های compose، متد `$disconnect` باید با `$$disconnect` نوشته شود تا compose آن را interpolate نکند.

## هدف
ایجاد layout اصلی Dashboard با Metronic و تنظیم NextAuth برای ادمین‌ها.

## پیش‌نیاز
✅ فاز 3 کامل — API و Worker کار می‌کنند
✅ `apps/ai-print/` skeleton آماده است

---

## تسک 4.1.1: تنظیم NextAuth

### `apps/ai-print/lib/auth.ts`:
```ts
export { authOptions } from '@atlas/auth'
export { default } from '@atlas/auth'
```

### `apps/ai-print/app/api/auth/[...nextauth]/route.ts`:
```ts
export { GET, POST } from '@/lib/auth'
```

**کامیت:** `feat(ai-print-dashboard): setup NextAuth`

---

## تسک 4.1.2: Layout اصلی Metronic

### `apps/ai-print/app/layout.tsx`:
```tsx
import type { Metadata } from 'next'
import { Providers } from './providers'
import '@/app/globals.css'

export const metadata: Metadata = {
  title: 'AI Print Platform',
  description: 'پنل مدیریت پلتفرم چاپ هوشمند',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
```

**کامیت:** `feat(ai-print-dashboard): add root layout`

---

## تسک 4.1.3: Sidebar و Header

### `apps/ai-print/components/layouts/Sidebar.tsx`:
از `apps/etebar/components/layouts/` الگو بگیر — منوهای:
- داشبورد
- سفارشات
- Jobs
- Tenants
- تنظیمات

### `apps/ai-print/components/layouts/Header.tsx`:
از `apps/etebar/components/layouts/` الگو بگیر — شامل:
- نام کاربر
- خروج

**کامیت:** `feat(ai-print-dashboard): add sidebar and header`

---

## تسک 4.1.4: صفحه Login

### `apps/ai-print/app/login/page.tsx`:
```tsx
'use client'
import { signIn } from 'next-auth/react'
import { useState } from 'react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await signIn('credentials', { email, password, callbackUrl: '/dashboard' })
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <form onSubmit={handleSubmit} className="w-96 space-y-4">
        <h1 className="text-2xl font-bold">ورود به پنل</h1>
        <input type="email" value={email} onChange={e => setEmail(e.target.value)} 
          className="w-full border p-2" placeholder="ایمیل" />
        <input type="password" value={password} onChange={e => setPassword(e.target.value)}
          className="w-full border p-2" placeholder="رمز عبور" />
        <button type="submit" className="w-full bg-blue-600 text-white p-2">ورود</button>
      </form>
    </div>
  )
}
```

**کامیت:** `feat(ai-print-dashboard): add login page`

---

## تسک 4.1.5: صفحه Dashboard اصلی

### `apps/ai-print/app/dashboard/page.tsx`:
```tsx
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">داشبورد AI Print</h1>
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded shadow">
          <h3>کل سفارشات</h3>
          <p className="text-2xl font-bold">0</p>
        </div>
        {/* سایر KPI cards */}
      </div>
    </div>
  )
}
```

**کامیت:** `feat(ai-print-dashboard): add dashboard home page`

---

## خلاصه فاز 4.1
- NextAuth تنظیم شد
- Layout Metronic با Sidebar و Header
- صفحه Login
- صفحه Dashboard اصلی
