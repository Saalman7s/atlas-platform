# فاز 4 — بخش 1: Dashboard Layout و Auth

## هدف
ایجاد layout اصلی Dashboard با Metronic و تنظیم NextAuth برای ادمین‌ها.

## پیش‌نیاز
✅ فاز 3 کامل — API و Worker کار می‌کنند
✅ `core/apps/ai-print/` skeleton آماده است

---

## تسک 4.1.1: تنظیم NextAuth

### `core/apps/ai-print/lib/auth.ts`:
```ts
export { authOptions } from '@atlas/auth'
export { default } from '@atlas/auth'
```

### `core/apps/ai-print/app/api/auth/[...nextauth]/route.ts`:
```ts
export { GET, POST } from '@/lib/auth'
```

**کامیت:** `feat(ai-print-dashboard): setup NextAuth`

---

## تسک 4.1.2: Layout اصلی Metronic

### `core/apps/ai-print/app/layout.tsx`:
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

### `core/apps/ai-print/components/layouts/Sidebar.tsx`:
از `core/apps/etebar/components/layouts/` الگو بگیر — منوهای:
- داشبورد
- سفارشات
- Jobs
- Tenants
- تنظیمات

### `core/apps/ai-print/components/layouts/Header.tsx`:
از `core/apps/etebar/components/layouts/` الگو بگیر — شامل:
- نام کاربر
- خروج

**کامیت:** `feat(ai-print-dashboard): add sidebar and header`

---

## تسک 4.1.4: صفحه Login

### `core/apps/ai-print/app/login/page.tsx`:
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

### `core/apps/ai-print/app/dashboard/page.tsx`:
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
