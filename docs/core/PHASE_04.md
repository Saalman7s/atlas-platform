# فاز 4: ایجاد App فیش حقوقی (Payroll) - Skeleton

## هدف فاز
ایجاد ساختار پایه app جدید برای سامانه فیش حقوقی با استفاده از shared packages

## پیش‌نیاز
✅ فازهای 1، 2، 3 تکمیل شده باشد
✅ App etebar با packages مشترک کار کند

## ⚠️ نکات مهم قبل از شروع (حاصل از فازهای قبل)

### قانون طلایی — هیچ dependency در package.json app نباشد
- **package.json هر app فقط `name`، `version`، `private`، `scripts` دارد — بدون dependencies**
- همه packages از `node_modules` روت (mount شده در docker) resolve می‌شوند
- نسخه‌های واقعی: `next@16.1.6`، `react@19.2.4`، `typescript@5.9.3`، `next-auth@4.24.13`
- از `workspace:*` در package.json **استفاده نکن**

### resolve کردن @etebar/* packages
- **دو جا** باید تنظیم شود: `tsconfig.json` (paths) و `next.config.ts` (transpilePackages)
- الگوی دقیق در OVERVIEW.md موجود است — عیناً کپی کن

### metronic و CSS
- metronic در `core/apps/etebar/metronic/` است
- در `globals.css` payroll باید از `../etebar/metronic/` import شود
- فونت Vazirmatn در `core/apps/etebar/public/fonts/` است — یک `public/fonts` symlink یا دایرکتوری لازم است

### Docker
- `payroll-app` service در `docker-compose.yml` آماده است (profile: payroll)
- image همان `etebar-etebar-app` را بعد از build می‌سازد — **قبل از اولین اجرا باید build شود**:
  ```bash
  docker compose build payroll-app
  docker compose --profile payroll up -d payroll-app
  ```
- entrypoint.sh بدون تغییر — payroll فقط `npm run dev` می‌زند

---

## بخش 1: ایجاد ساختار پایه App

### تسک 1.1: ایجاد پوشه و ساختار اولیه

#### دستورات:
```bash
cd core/apps

# ایجاد پوشه payroll
mkdir -p payroll

cd payroll

# ایجاد ساختار Next.js
mkdir -p app/{api,dashboard}
mkdir -p components/{contracts,slips,personnel}
mkdir -p lib
mkdir -p public

#### کامیت:
bash
git add .
git commit -m "feat(payroll): create app structure"

#### گزارش:

✅ تسک 1.1 انجام شد: ایجاد ساختار پوشه‌ها
📝 تغییرات: پوشه‌های اصلی app ایجاد شد
💾 کامیت: feat(payroll): create app structure
⏭️ تسک بعدی: ایجاد package.json

---

### تسک 1.2: ایجاد package.json

#### محتوای فایل:
```json
{
  "name": "payroll",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  }
}
```

> ⚠️ بدون هیچ `dependencies` یا `devDependencies` — همه از node_modules روت resolve می‌شوند

#### دستورات:
bash
cat > package.json << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add package.json
git commit -m "feat(payroll): add package.json"

#### گزارش:

✅ تسک 1.2 انجام شد: ایجاد package.json
📝 تغییرات: dependencies و scripts تعریف شد
💾 کامیت: feat(payroll): add package.json
⏭️ تسک بعدی: ایجاد tsconfig

---

### تسک 1.3: ایجاد tsconfig.json

#### محتوای فایل:
```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./*"],
      "@etebar/database": ["../../packages/database/src/index.ts"],
      "@etebar/auth":     ["../../packages/auth/index.ts"],
      "@etebar/types":    ["../../packages/types/index.ts"],
      "@etebar/config":   ["../../packages/config/index.ts"],
      "@etebar/ui":       ["../../packages/ui/index.ts"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts", ".next/dev/types/**/*.ts"],
  "exclude": ["node_modules", ".next"]
}
```

> ⚠️ از `"extends": "../etebar/tsconfig.json"` **استفاده نکن** — مستقیم بنویس

#### دستورات:
bash
cat > tsconfig.json << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add tsconfig.json
git commit -m "feat(payroll): add typescript config"

#### گزارش:

✅ تسک 1.3 انجام شد: ایجاد tsconfig
📝 تغییرات: TypeScript configuration
💾 کامیت: feat(payroll): add typescript config
⏭️ تسک بعدی: ایجاد next.config

---

### تسک 1.4: ایجاد next.config.js

#### محتوای فایل:
```ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {},
  transpilePackages: ['@etebar/database', '@etebar/auth', '@etebar/types', '@etebar/config', '@etebar/ui'],
};

export default nextConfig;
```

> فایل باید `next.config.ts` باشد (نه `.js`) — همان الگوی etebar

#### دستورات:
bash
cat > next.config.js << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add next.config.js
git commit -m "feat(payroll): add next.js config"

#### گزارش:

✅ تسک 1.4 انجام شد: ایجاد next.config
📝 تغییرات: Next.js configuration با transpilePackages
💾 کامیت: feat(payroll): add next.js config
⏭️ بخش بعدی: Environment و Auth

---

## بخش 2: تنظیمات Environment و Auth

### تسک 2.1: ایجاد .env.example

#### محتوای فایل:
> ⚠️ **env file لازم نیست ایجاد شود** — payroll از همان `.env.development` روت استفاده می‌کند که در docker-compose با `env_file` تنظیم شده.
> `NEXTAUTH_URL` برای payroll در docker-compose به `http://localhost:3003` تنظیم شده.

---

### تسک 2.2: ایجاد NextAuth API route

#### محتوای فایل app/api/auth/[...nextauth]/route.ts:
```ts
import handler from "@/lib/auth"
export { handler as GET, handler as POST }
```

#### همچنین باید lib/auth.ts ساخته شود:
```ts
export { authOptions } from '@etebar/auth'
export { default } from '@etebar/auth'
```

#### و lib/db.ts:
```ts
export { prisma as db } from '@etebar/database'
export * from '@etebar/database'
```

#### دستورات:
bash
mkdir -p app/api/auth/\[...nextauth\]

cat > app/api/auth/\[...nextauth\]/route.ts << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add app/api/auth
git commit -m "feat(payroll): add NextAuth API route"

#### گزارش:

✅ تسک 2.2 انجام شد: تنظیم NextAuth
📝 تغییرات: NextAuth route با استفاده از shared auth
💾 کامیت: feat(payroll): add NextAuth API route
⏭️ بخش بعدی: صفحات اصلی

---

## بخش 3: ایجاد صفحات اصلی

### تسک 3.1: ایجاد Layout اصلی

#### محتوای فایل app/layout.tsx:
```tsx
import type { Metadata } from 'next'
import { Toaster } from 'sonner'
import { Providers } from './providers'
import './globals.css'

export const metadata: Metadata = {
  title: { template: '%s | فیش حقوقی', default: 'فیش حقوقی - سامانه مدیریت فیش حقوقی' },
  description: 'سامانه مدیریت فیش‌های حقوقی پرسنل',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className="h-full" suppressHydrationWarning>
      <body className="antialiased flex h-full text-base text-foreground bg-background">
        <Providers>{children}</Providers>
        <Toaster position="top-center" richColors closeButton dir="rtl" />
      </body>
    </html>
  )
}
```

#### دستورات:
bash
cat > app/layout.tsx << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add app/layout.tsx
git commit -m "feat(payroll): add root layout"

#### گزارش:

✅ تسک 3.1 انجام شد: ایجاد root layout
📝 تغییرات: Layout با RTL support
💾 کامیت: feat(payroll): add root layout
⏭️ تسک بعدی: صفحه اصلی


### تسک 3.2: ایجاد globals.css و providers.tsx

#### محتوای فایل app/globals.css:
```css
@import "tailwindcss";
@import "tw-animate-css";
@source "../etebar/metronic/components";
@import "../etebar/metronic/css/config.reui.css";
@import "../etebar/metronic/css/demos/demo1.css";
@import "../etebar/metronic/components/keenicons/assets/styles.css";
@import "../etebar/metronic/css/components/scrollable.css";
```

> ⚠️ **مهم**: از `../etebar/metronic/` استفاده کن (همان metronic etebar) — نه tailwind v3 syntax

#### محتوای فایل app/providers.tsx:
```tsx
"use client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"
import { SessionProvider } from "next-auth/react"

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())
  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </SessionProvider>
  )
}
```

#### کامیت:
```bash
git add app/globals.css app/providers.tsx
git commit -m "feat(payroll): add global styles and providers"
```

#### گزارش:

✅ تسک 3.2 انجام شد: ایجاد global styles و providers
💾 کامیت: feat(payroll): add global styles and providers
⏭️ تسک بعدی: صفحه اصلی

---

### تسک 3.3: ایجاد صفحه اصلی (Home/Login redirect)

#### محتوای فایل app/page.tsx:
typescript
import { redirect } from 'next/navigation'
import { getServerSession } from '@etebar/auth'

export default async function HomePage() {
  const session = await getServerSession()
  
  if (session) {
    redirect('/dashboard')
  }
  
  redirect('/login')
}

#### دستورات:
bash
cat > app/page.tsx << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add app/page.tsx
git commit -m "feat(payroll): add home page with redirect"

#### گزارش:

✅ تسک 3.3 انجام شد: صفحه اصلی
💾 کامیت: feat(payroll): add home page with redirect
⏭️ تسک بعدی: صفحه لاگین

---

### تسک 3.4: ایجاد صفحه Login

#### محتوای فایل app/login/page.tsx:
typescript
'use client'

import { signIn } from 'next-auth/react'
import { useState } from 'react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    
    await signIn('credentials', {
      email,
      password,
      callbackUrl: '/dashboard',
    })
    
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow">
        <h2 className="text-center text-3xl font-bold">
          ورود به سامانه فیش حقوقی
        </h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium">ایمیل</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border rounded-md"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium">رمز عبور</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border rounded-md"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'در حال ورود...' : 'ورود'}
          </button>
        </form></div>
    </div>
  )
}

#### دستورات:
bash
mkdir -p app/login

cat > app/login/page.tsx << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add app/login
git commit -m "feat(payroll): add login page"

#### گزارش:

✅ تسک 3.4 انجام شد: صفحه لاگین
💾 کامیت: feat(payroll): add login page
⏭️ بخش بعدی: Dashboard

---

## بخش 4: ایجاد Dashboard

### تسک 4.1: ایجاد Dashboard Layout

#### محتوای فایل app/dashboard/layout.tsx:
typescript
import { redirect } from 'next/navigation'
import { getServerSession } from '@etebar/auth'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession()
  
  if (!session) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold">سامانه فیش حقوقی</h1>
            </div>
            <div className="flex items-center space-x-4 space-x-reverse">
              <span>{session.user?.name}</span>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  )
}

#### دستورات:
bash
cat > app/dashboard/layout.tsx << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add app/dashboard/layout.tsx
git commit -m "feat(payroll): add dashboard layout"

#### گزارش:

✅ تسک 4.1 انجام شد: Dashboard layout
💾 کامیت: feat(payroll): add dashboard layout
⏭️ تسک بعدی: صفحه اصلی dashboard

---

### تسک 4.2: ایجاد صفحه اصلی Dashboard

#### محتوای فایل app/dashboard/page.tsx:
typescript
import Link from 'next/link'

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">داشبورد</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          href="/dashboard/contracts"
          className="p-6 bg-white rounded-lg shadow hover:shadow-lg transition"
        >
          <h3 className="text-lg font-semibold mb-2">پیمان‌ها</h3>
          <p className="text-gray-600">مدیریت پیمان‌های حقوقی</p>
        </Link>

        <Link
          href="/dashboard/personnel"
          className="p-6 bg-white rounded-lg shadow hover:shadow-lg transition"
        >
          <h3 className="text-lg font-semibold mb-2">پرسنل</h3>
          <p className="text-gray-600">مدیریت اطلاعات پرسنل</p>
        </Link>

        <Link
          href="/dashboard/slips"
          className="p-6 bg-white rounded-lg shadow hover:shadow-lg transition"
        >
          <h3 className="text-lg font-semibold mb-2">فیش‌های حقوقی</h3>
          <p className="text-gray-600">مشاهده و مدیریت فیش‌ها</p>
        </Link>
      </div>
    </div>
  )
}

#### دستورات:
bash
cat > app/dashboard/page.tsx << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add app/dashboard/page.tsx
git commit -m "feat(payroll): add dashboard home page"

#### گزارش:

✅ تسک 4.2 انجام شد: صفحه اصلی dashboard
💾 کامیت: feat(payroll): add dashboard home page
⏭️ بخش بعدی: صفحات placeholder

## بخش 5: صفحات Placeholder

### تسک 5.1: صفحه پیمان‌ها

#### محتوای فایل app/dashboard/contracts/page.tsx:
```typescript
export default function ContractsPage() {
  return (
<div>
<h2 className="text-2xl font-bold mb-4">مدیریت پیمان‌ها</h2><div className="bg-white p-6 rounded-lg shadow">
<p className="text-gray-600">این بخش در فاز 5 پیاده‌سازی می‌شود</p>
</div>
</div>
  )
}

#### دستورات:
bash
mkdir -p app/dashboard/contracts

cat > app/dashboard/contracts/page.tsx << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add app/dashboard/contracts
git commit -m "feat(payroll): add contracts placeholder page"

#### گزارش:

✅ تسک 5.1 انجام شد: صفحه پیمان‌ها
💾 کامیت: feat(payroll): add contracts placeholder page
⏭️ تسک بعدی: صفحه پرسنل

---

### تسک 5.2: صفحه پرسنل

#### محتوای فایل app/dashboard/personnel/page.tsx:
typescript
export default function PersonnelPage() {
  return (
<div>
<h2 className="text-2xl font-bold mb-4">مدیریت پرسنل</h2>
<div className="bg-white p-6 rounded-lg shadow">
<p className="text-gray-600">این بخش در فاز 5 پیاده‌سازی می‌شود</p>
</div>
</div>
  )
}

#### دستورات:
bash
mkdir -p app/dashboard/personnel

cat > app/dashboard/personnel/page.tsx << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add app/dashboard/personnel
git commit -m "feat(payroll): add personnel placeholder page"

#### گزارش:

✅ تسک 5.2 انجام شد: صفحه پرسنل
💾 کامیت: feat(payroll): add personnel placeholder page
⏭️ تسک بعدی: صفحه فیش‌ها

---

### تسک 5.3: صفحه فیش‌های حقوقی

#### محتوای فایل app/dashboard/slips/page.tsx:
typescript
export default function SlipsPage() {
  return (
<div>
<h2 className="text-2xl font-bold mb-4">فیش‌های حقوقی</h2>
<div className="bg-white p-6 rounded-lg shadow">
<p className="text-gray-600">این بخش در فاز 5 پیاده‌سازی می‌شود</p>
</div>
</div>
  )
}

#### دستورات:
bash
mkdir -p app/dashboard/slips

cat > app/dashboard/slips/page.tsx << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add app/dashboard/slips
git commit -m "feat(payroll): add slips placeholder page"

#### گزارش:

✅ تسک 5.3 انجام شد: صفحه فیش‌ها
💾 کامیت: feat(payroll): add slips placeholder page
⏭️ بخش بعدی: نصب و تست

---

## بخش 6: نصب Dependencies و تست

### تسک 6.1: نصب dependencies

#### دستورات:
bash
cd ../../..  # برگشت به root
pnpm install

#### چک‌لیست:
- [x] pnpm install بدون خطا اجرا شد
- [x] node_modules در payroll ایجاد شد
- [x] workspace dependencies لینک شدند

#### گزارش:

✅ تسک 6.1 انجام شد: نصب dependencies
📝 تغییرات: تمام پکیج‌ها نصب شدند
⏭️ تسک بعدی: Type check

---

### تسک 6.2: Type Check

#### دستورات:
bash
cd core/apps/payroll
pnpm type-check

#### چک‌لیست:
- [x] TypeScript بدون خطا compile شد
- [x] تمام imports از shared packages کار می‌کنند

#### در صورت خطا:
bash
# بررسی خطاها
pnpm type-check 2>&1 | tee type-errors.log

# رفع خطاهای احتمالی import

#### گزارش:

✅ تسک 6.2 انجام شد: Type check موفق
📝 نتیجه: بدون خطای TypeScript
⏭️ تسک بعدی: Build test

---

### تسک 6.3: Build Test

#### دستورات:
bash
pnpm build

#### چک‌لیست:
- [x] Build بدون خطا تکمیل شد
- [x] فولدر .next ایجاد شد
- [x] تمام صفحات compile شدند

#### گزارش:

✅ تسک 6.3 انجام شد: Build موفق
📝 نتیجه: App آماده production است
⏭️ تسک بعدی: Dev server test

---

### تسک 6.4: تست Dev Server

#### دستورات:
bash
# در یک ترمینال جدید
pnpm dev

#### چک‌لیست:
- [x] Server روی port 3003 اجرا شد
- [x] صفحه login در مرورگر باز می‌شود: http://localhost:3003
- [x] redirect از / به /login کار می‌کند
- [x] UI به درستی نمایش داده می‌شود

#### نکته:
این دستور را خودت اجرا نکن - فقط به کاربر بگو که تست کند

#### گزارش:

✅ تسک 6.4 انجام شد: راهنمای تست
📝 دستور: pnpm dev در core/apps/payroll
🌐 آدرس: http://localhost:3001
⏭️ تسک بعدی: کامیت نهایی

---

## بخش 7: کامیت نهایی و مستندات

### تسک 7.1: ایجاد README برای payroll

#### محتوای فایل README.md:
markdown
# Payroll App - سامانه فیش حقوقی

## توضیحات
اپلیکیشن مدیریت فیش‌های حقوقی پرسنل در چندین پیمان

## نصب و اجرا

\`\`\`bash
# نصب dependencies
pnpm install

# اجرای development server
pnpm dev

# Build برای production
pnpm build

# اجرای production
pnpm start
\`\`\`

## آدرس
- Development: http://localhost:3001
- Production: تنظیم شود

## ساختار
- `/app` - صفحات و routing
- `/components` - کامپوننت‌های UI
- `/lib` - توابع کمکی

## Shared Packages
- `@etebar/database` - Prisma و database
- `@etebar/auth` - احراز هویت
- `@etebar/ui` - کامپوننت‌های مشترک
- `@etebar/types` - Type definitions
- `@etebar/config` - تنظیمات مشترک

#### دستورات:
bash
cat > README.md << 'EOF'
[محتوای بالا]
EOF

#### کامیت:
bash
git add README.md
git commit -m "docs(payroll): add README"

#### گزارش:

✅ تسک 7.1 انجام شد: ایجاد README
💾 کامیت: docs(payroll): add README
⏭️ تسک بعدی: کامیت نهایی فاز

---

### تسک 7.2: کامیت نهایی فاز 4

#### دستورات:
bash
cd ../../..  # برگشت به root
git add .
git commit -m "feat: complete phase 4 - payroll app skeleton

- Created payroll app structure
- Added authentication with NextAuth
- Created dashboard layout and pages
- Added placeholder pages for contracts, personnel, slips
- Configured workspace dependencies
- All builds and type checks passing"

#### گزارش:

✅ تسک 7.2 انجام شد: کامیت نهایی
💾 کامیت: feat: complete phase 4 - payroll app skeleton
🎉 فاز 4 تکمیل شد

---

## خلاصه فاز 4

### ✅ انجام شده:
1. ساختار پایه app payroll
2. تنظیمات TypeScript و Next.js
3. پیکربندی NextAuth
4. صفحات login و dashboard
5. صفحات placeholder برای بخش‌های اصلی
6. نصب و تست موفق

### 📦 فایل‌های ایجاد شده:
- `core/apps/payroll/package.json`
- `core/apps/payroll/tsconfig.json`
- `core/apps/payroll/next.config.js`
- `core/apps/payroll/app/layout.tsx`
- `core/apps/payroll/app/page.tsx`
- `core/apps/payroll/app/login/page.tsx`
- `core/apps/payroll/app/dashboard/layout.tsx`
- `core/apps/payroll/app/dashboard/page.tsx`
- `core/apps/payroll/app/dashboard/{contracts,personnel,slips}/page.tsx`
- `core/apps/payroll/README.md`

### 🔄 وضعیت:
App payroll به عنوان skeleton آماده است و منتظر پیاده‌سازی ویژگی‌ها در فاز 5

### ⏭️ فاز بعدی:
فاز 5 - پیاده‌سازی ویژگی‌های اصلی payroll app
