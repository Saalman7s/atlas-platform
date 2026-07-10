# پلن تبدیل پروژه Etebar به Multi-App Platform

## هدف کلی
تبدیل پروژه تک‌برنامه‌ای etebar به یک پلتفرم core با معماری monorepo که شامل دو app مجزا باشد:
1. **App اعتبار** (Etebar) - سامانه کسر از حقوق
2. **App فیش حقوقی** (Payroll) - سامانه مدیریت و نمایش فیش حقوقی

## ساختار نهایی
```
core/
├── apps/
│   ├── etebar/      # سامانه کسر از حقوق
│   └── payroll/     # سامانه فیش حقوقی
├── packages/
│   ├── ui/          # کامپوننت‌های مشترک
│   ├── database/    # Prisma schema مشترک
│   ├── auth/        # احراز هویت
│   ├── config/      # تنظیمات
│   └── types/       # Type definitions
└── metronic/        # قالب مرجع

## فازهای اجرایی

### فاز 1: Setup Monorepo و ساختار پایه
**مدت زمان تخمینی**: 1 روز

**تسک‌های کلیدی**:
- ایجاد ساختار پوشه‌های core
- تنظیم pnpm workspace
- انتقال پروژه فعلی به apps/etebar
- تنظیم package.json ها
- کامیت: "feat: setup monorepo structure"

**خروجی**: ساختار monorepo آماده با etebar در apps/

---

### فاز 2: استخراج Shared Packages
**مدت زمان تخمینی**: 2-3 روز

**تسک‌های کلیدی**:
- استخراج UI components به packages/ui
- جداسازی Prisma schema به packages/database
- استخراج auth logic به packages/auth
- ایجاد packages/config و packages/types
- تنظیم dependencies بین packages
- کامیت‌های جداگانه برای هر package

**خروجی**: 5 package مشترک قابل استفاده در هر دو app

---

### فاز 3: Refactor App اعتبار
**مدت زمان تخمینی**: 2 روز

**تسک‌های کلیدی**:
- تغییر imports به packages مشترک
- حذف کدهای تکراری
- تست عملکرد کامل app
- رفع باگ‌های احتمالی
- کامیت: "refactor: migrate etebar to use shared packages"

**خروجی**: App اعتبار با استفاده از packages مشترک

---

### فاز 4: ایجاد App فیش حقوقی - Skeleton
**مدت زمان تخمینی**: 1 روز

**تسک‌های کلیدی**:
- ایجاد ساختار apps/payroll
- Setup Next.js config
- ایجاد مدل‌های داده (PayrollSlip, PayrollContract)
- ایجاد layout و صفحه اصلی
- کامیت: "feat: create payroll app skeleton"

**خروجی**: ساختار پایه app فیش حقوقی

---

### ✅ فاز 5: پیاده‌سازی ویژگی‌های App فیش حقوقی (کامل شد)
**مدت زمان تخمینی**: 3-4 روز

**تسک‌های کلیدی**:
- API routes (CRUD فیش‌ها، پیمان‌ها)
- صفحات dashboard (لیست، جزئیات، آپلود)
- فرم آپلود تکی و دسته‌ای
- مدیریت پیمان‌ها
- نمایش فیش برای پرسنل
- سیستم دسترسی (RBAC)
- کامیت‌های جداگانه برای هر feature

**خروجی**: App فیش حقوقی کامل و آماده استفاده

---

## دستورالعمل‌های اجرا برای Claude

### قبل از شروع هر فاز:
1. فایل `.md` مفصل فاز را مطالعه کن
2. لیست تسک‌ها را بررسی کن
3. از ساختار فعلی پروژه مطلع شو

### حین اجرای هر تسک:
1. تسک را کامل پیاده‌سازی کن
2. تست کن که کار می‌کند
3. یک کامیت با پیام مشخص بزن
4. گزارش مختصر به کاربر بده

### فرمت گزارش بعد از هر تسک:

✅ تسک انجام شد: [نام تسک]
📝 تغییرات: [خلاصه تغییرات]
💾 کامیت: [پیام کامیت]
⏭️ تسک بعدی: [نام تسک بعدی]

### فرمت کامیت‌ها (Conventional Commits):
- `feat(scope): [توضیح]` - ویژگی جدید- مثال: `feat(payroll): add payslip upload API`
- `refactor(scope): [توضیح]` - بازسازی کد
  - مثال: `refactor(etebar): migrate to shared auth package`
- `fix(scope): [توضیح]` - رفع باگ
  - مثال: `fix(ui): resolve button alignment issue`
- `chore(scope): [توضیح]` - کارهای عمومی
  - مثال: `chore(monorepo): setup pnpm workspace`
- `docs: [توضیح]` - تغییرات مستندات
- `test(scope): [توضیح]` - اضافه کردن تست

**Scope می‌تواند باشد**: `etebar`, `payroll`, `ui`, `database`, `auth`, `config`, `types`, `monorepo`
---

## نکات مهم

1. **استفاده مجدد از Metronic**: از layout و کامپوننت‌های موجود استفاده کن
2. **Multi-tenant**: Organization به عنوان tenant اصلی
3. **Shared Personnel**: جدول Personnel در هر دو app مشترک است
4. **RBAC**: نقش‌های جدید برای payroll اضافه شود
5. **File Storage**: از سیستم فایل موجود برای PDFها استفاده کن


## محدودیت‌های فنی مهم برای Agent

### ⚠️ محدودیت حجم خروجی در هر Patch
- **هر patch نباید بیشتر از 1200 توکن خروجی داشته باشد**
- اگر تسکی نیاز به کد بیشتری دارد:
  1. آن را به چند patch کوچک‌تر تقسیم کن
  2. هر patch را جداگانه اجرا و کامیت کن
  3. در آخر یک بار دیگر کل کد را چک کن
  4. اگر مشکلی بود، با یک patch نهایی اصلاح کن

### مثال تقسیم‌بندی:
- Patch 1: ایجاد فایل و interface‌ها (< 1200 token)
- Patch 2: پیاده‌سازی logic اصلی (< 1200 token)
- Patch 3: تست و رفع باگ (< 1200 token)
- Patch 4: بررسی نهایی و اصلاحات (< 1200 token)

## ارتباط با مستندات دیگر

### docs/etebar/PROJECT_CONTEXT.md
- **قبل از شروع هر فاز، حتماً PROJECT_CONTEXT.md را مطالعه کن**
- این فایل شامل:
  - معماری کامل سامانه کسر از حقوق (Etebar)
  - فرآیندهای کسب‌وکار دقیق
  - مدل‌های داده و روابط
  - نقش‌ها و دسترسی‌ها
  - الزامات امنیتی و عملکردی

### پروپوزال فیش حقوقی
- الزامات کامل app فیش حقوقی در فایل پروپوزال آمده
- شامل: نقش‌ها، ماژول‌ها، گزارشات، و احراز هویت

## نکات مشترک بین Etebar و Payroll

### داده‌های مشترک:
- **Personnel**: جدول پرسنل در `packages/database` مشترک است
- **Organization**: هر دو app از همان organization استفاده می‌کنند
- **Authentication**: سیستم احراز هویت یکسان (OTP برای پرسنل، Password برای مدیران)

### نقش‌های جدید برای Payroll:
- `FINANCE_MANAGER`: مدیر مالی که فیش‌ها را آپلود می‌کند
- `CONTRACT_ADMIN`: مدیر قراردادها (پیمان‌ها)
- نقش `EMPLOYEE` در هر دو app مشترک است

### ذخیره‌سازی فایل:
- از سیستم فایل موجود برای PDF فیش‌ها استفاده کن
- مسیر: `/uploads/payslips/{organizationId}/{year}/{month}/`

## چک‌لیست قبل از شروع هر فاز

- [x] PROJECT_CONTEXT.md را خواندم
- [x] پروپوزال مربوطه را بررسی کردم
- [x] ساختار فعلی پروژه را چک کردم (`git status`, `tree`)
- [x] dependencies موجود را بررسی کردم
- [x] تسک‌های فاز را به patch‌های < 1200 توکن تقسیم کردم
- [x] برنامه کامیت‌ها را مشخص کردم


---

## استراتژی Deployment و Containerization

### Development
- یک `docker-compose.dev.yml` با دو app service
- هر دو app در یک network مشترک
- `node_modules` از root monorepo mount می‌شود (read-only)
- `payroll-app` با profile جداگانه — تا فاز 4 غیرفعال است
- Focus: سرعت توسعه

### Production — سرور مرکزی (Cloud/Hybrid)
- **Deployment Type**: `CLOUD` یا `HYBRID`
- هر دو app روی یک سرور
- Nginx reverse proxy برای routing
- Backup متمرکز و مانیتورینگ یکپارچه

### Production — سرور مشتری (On-Premise)
- **Deployment Type**: `ON_PREMISE`
- کانتینرهای جداگانه برای هر app
- دیتابیس local با backup خودکار
- **هدف**: پایداری در صورت قطع اینترنت
- هر app می‌تواند مستقل کار کند
- Sync دوره‌ای با سرور مرکزی هنگام اتصال اینترنت

### نکات مهم
- Schema دیتابیس در هر سه حالت یکسان است (`packages/database`)
- Migration strategy باید با توجه به on-premise طراحی شود
- سیستم sync برای همگام‌سازی داده بین on-premise و cloud

---

## نکات مهم فنی — حاصل از تجربه فاز 1

### ساختار node_modules (بسیار مهم)

- **همه dependencies فقط در `package.json` روت تعریف می‌شوند**
- `apps/*/package.json` فقط `name`، `scripts`، و config مخصوص app (مثل `prisma`) دارد — **هیچ dependency نباید اینجا اضافه شود**
- `node_modules/` فقط در روت پروژه وجود دارد و توسط docker-compose به صورت read-only mount می‌شود
- اگر app خاصی پکیج اضافه‌ای خواست، باز هم در `package.json` روت اضافه می‌شود

**دستور نصب پکیج جدید:**
```bash
# از روت پروژه
pnpm add <package-name>

# اگر فقط devDependency است
pnpm add -D <package-name>
```

### Docker — نکات حیاتی

- **Dockerfile از image موجود (`etebar-app:latest`) build می‌کند** — به registry اینترنتی نیاز ندارد
- هیچ‌گاه `npm install` یا `pnpm install` داخل Dockerfile اجرا نشود — node_modules از host mount می‌شود
- اگر image پایه وجود نداشت، باید ابتدا یک image اولیه از روی یک base image موجود ساخته شود
- **npm registry:** از `https://mirror-npm.runflare.com` استفاده شود (در `.npmrc` روت تنظیم شده)
- **docker registry:** `mirror-docker.runflare.com` ممکن است در دسترس نباشد — `daemon.json` را بررسی کن

**ساختار volume های docker:**
```
./apps         → /app/apps        (delegated — apps source code)
./packages     → /app/packages    (delegated — shared packages source code)
./vendor       → /app/vendor      (delegated — shared assets مثل metronic)
./node_modules → /app/node_modules (read-only — از host)
named volume   → /app/apps/<name>/.next  (cache جداگانه هر app)
```

**rebuild image (فقط وقتی entrypoint.sh تغییر کرد):**
```bash
DOCKER_BUILDKIT=1 docker build --pull=false -t etebar-app -f docker/dev/Dockerfile .
docker compose up -d etebar-app
```

### Migration و Prisma

- **Migration فقط توسط `etebar-app` اجرا می‌شود** (در entrypoint.sh)
- اگر DB داده داشت ولی `_prisma_migrations` جدول نداشت، باید baseline زد:
```bash
docker compose run --rm --entrypoint sh etebar-app -c "
  node_modules/.bin/prisma migrate resolve --applied <migration_name> \
    --config=packages/core/database/prisma.config.etebar.ts
"
```
- `prisma/migrations/` را همیشه track کن — فقط `prisma/generated/` باید ignore شود
- **schema هر app جدا است** (بعد از تفکیک per-app): etebar در `packages/core/database/prisma/etebar/schema.prisma`، به همراه `payroll/`، `ai-print/`، `aatilis/`، `mizban/` — schema مشترک قدیمی (`packages/core/database/prisma/schema.prisma`) حذف شده و dead بود
- seed فایل: `packages/core/database/prisma/etebar/seed.ts` (هر app فایل seed خودش را دارد)

### Git — قوانین

- فایل‌های auto-generated هرگز commit نشوند: `*.tsbuildinfo`، `next-env.d.ts`، `pnpm-lock.yaml` داخل apps
- `metronic/` داخل هر app نباید track شود (فقط reference template است)
- فایل‌های docker، `.gitignore`، `.npmrc` فقط در روت پروژه نگهداری می‌شوند — داخل app کپی نشوند
- هر app یک `.gitignore` مخصوص خودش نداشته باشد — `.gitignore` روت کافی است

### راه‌اندازی در محیط جدید (onboarding)

```bash
# 1. clone
git clone <repo>
cd etebar

# 2. نصب dependencies روی host
pnpm install --registry https://mirror-npm.runflare.com

# 3. env file
cp .env.example .env.development
# مقادیر لازم را پر کن

# 4. بالا آوردن سرویس‌ها
docker compose up -d

# 5. در اولین اجرا روی DB جدید، migration خودکار اجرا می‌شود
# اگر DB از قبل داده داشت، baseline بزن (دستور بالا)
```

### Payroll App

- `payroll-app` در `docker-compose.yml` با `profiles: [payroll]` تعریف شده — تا فعال‌سازی صریح اجرا نمی‌شود
- **etebar روی پورت `3002` اجرا می‌شود** (نه 3000)
- فعال‌سازی payroll:
```bash
docker compose --profile payroll up -d payroll-app
```
- **payroll روی پورت `3003` اجرا می‌شود**
- هر دو app از همان DB (`etebar`) و همان `node_modules` روت استفاده می‌کنند

---

## نکات مهم فنی — حاصل از تجربه فاز 2 و 3

### ساختار packages و resolve (بسیار مهم)

- **packages در node_modules نیستند** — آن‌ها فایل‌های local هستند در `packages/core/`
- برای resolve شدن `@atlas/*` در هر app، باید **دو جا** تنظیم شود:
  1. **tsconfig.json** — path aliases برای TypeScript:
  ```json
  "paths": {
    "@atlas/database": ["../../packages/database/src/index.ts"],
    "@atlas/auth":     ["../../packages/auth/index.ts"],
    "@atlas/types":    ["../../packages/types/index.ts"],
    "@atlas/config":   ["../../packages/config/index.ts"],
    "@atlas/ui":       ["../../packages/ui/index.ts"]
  }
  ```
  2. **next.config.ts** — transpilePackages برای bundler:
  ```ts
  transpilePackages: ['@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config', '@atlas/ui']
  ```
- از `workspace:*` در package.json ها **استفاده نکن** — همه چیز از طریق path aliases resolve می‌شود
- هر app جدید (مثل payroll) باید همین دو تنظیم را داشته باشد

### مسیر واقعی packages

| Package | مسیر index |
|---|---|
| `@atlas/database` | `packages/core/database/src/index.ts` |
| `@atlas/auth` | `packages/core/auth/index.ts` |
| `@atlas/types` | `packages/core/types/index.ts` |
| `@atlas/config` | `packages/core/config/index.ts` |
| `@atlas/ui` | `packages/core/ui/index.ts` |

### ساختار فعلی پس از فاز 3

- `apps/etebar/lib/db.ts` → re-export از `@atlas/database` (singleton prisma با نام `db`)
- `apps/etebar/lib/auth.ts` → re-export از `@atlas/auth`
- `apps/etebar/lib/rbac.ts` → re-export از `@atlas/auth`
- `apps/etebar/lib/current-user.ts` → re-export از `@atlas/auth`
- `apps/etebar/prisma/` → **حذف شد**؛ schema و migrations اکنون در `packages/core/database/prisma/`
- `packages/core/database/prisma/seed.ts` → seed فایل منتقل شده، اجرا از entrypoint.sh
- **UI components در etebar دست نخورده‌اند** (components/ui/, components/common/) — ۶۶۴ فایل از `@/components/ui/` استفاده می‌کنند که تغییر آن‌ها ریسک بالا دارد

### packages/auth — وابستگی‌های داخلی

- `packages/auth/lib/auth.ts` از `@atlas/database` (نه `@/lib/db`) import می‌کند
- `packages/auth/lib/current-user.ts` از `./auth` (نه `@/lib/auth`) import می‌کند
- `packages/auth/lib/rbac.ts` از `@atlas/database` (نه `@prisma/client`) import می‌کند
- `packages/auth/index.ts` باید **هم named exports و هم default export** داشته باشد:
  ```ts
  export * from './lib/auth'
  export { default } from './lib/auth'  // ← این خط مهم است
  export * from './lib/rbac'
  export * from './lib/current-user'
  ```

### Rebuild Image

- هر بار که `docker/dev/entrypoint.sh` تغییر کند، باید image rebuild شود:
  ```bash
  docker compose build etebar-app
  docker compose up -d etebar-app
  ```
- **`docker compose restart`** کافی نیست اگر entrypoint تغییر کرده باشد — باید rebuild کنی

### Seed

- seed فایل اکنون در `packages/core/database/prisma/seed.ts` است
- اجرا از `entrypoint.sh`: `node_modules/.bin/tsx packages/core/database/prisma/seed.ts`
- `prisma.seed` config در `packages/core/database/package.json` تنظیم شده

---

## الگوی دقیق ایجاد App جدید (برای فاز 4 و بعد)

> این الگو از روی etebar استخراج شده. هر app جدید باید **دقیقاً** همین ساختار را داشته باشد.

### ساختار فایل‌های ضروری یک app

```
apps/<appname>/
├── app/
│   ├── (auth)/
│   │   ├── layout.tsx          ← layout بدون sidebar
│   │   └── login/
│   │       └── page.tsx        ← صفحه لاگین با next-auth signIn
│   ├── api/
│   │   └── auth/
│   │       └── [...nextauth]/
│   │           └── route.ts    ← NextAuth handler
│   ├── dashboard/
│   │   ├── layout.tsx          ← layout با sidebar/navbar
│   │   └── page.tsx            ← صفحه اصلی dashboard
│   ├── globals.css             ← import از metronic css
│   ├── layout.tsx              ← root layout با Providers
│   ├── page.tsx                ← redirect به /dashboard
│   └── providers.tsx           ← SessionProvider + ThemeProvider + QueryClientProvider
├── components/
│   ├── providers/
│   │   └── session-provider.tsx
│   └── ...                     ← کامپوننت‌های مخصوص این app
├── lib/
│   ├── db.ts                   ← re-export از @atlas/database
│   └── ...
├── public/                     ← فقط symlink یا فایل‌های مخصوص این app
├── next.config.ts              ← الگو: دقیقاً مثل etebar
├── tsconfig.json               ← الگو: دقیقاً مثل etebar
└── package.json                ← فقط name و scripts — بدون dependencies
```

### next.config.ts — الگوی کامل (کپی از etebar)

```ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {},
  transpilePackages: ['@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config', '@atlas/ui'],
};

export default nextConfig;
```

### tsconfig.json — الگوی کامل (کپی از etebar، فقط `@/*` path عوض می‌شود)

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
      "@atlas/database": ["../../packages/database/src/index.ts"],
      "@atlas/auth":     ["../../packages/auth/index.ts"],
      "@atlas/types":    ["../../packages/types/index.ts"],
      "@atlas/config":   ["../../packages/config/index.ts"],
      "@atlas/ui":       ["../../packages/ui/index.ts"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts", ".next/dev/types/**/*.ts"],
  "exclude": ["node_modules", "metronic", ".next"]
}
```

### package.json — الگوی کامل (فقط name و scripts)

```json
{
  "name": "@atlas/<appname>",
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

> ⚠️ **هیچ `dependencies` در package.json app نباشد** — همه چیز از `node_modules` روت resolve می‌شود

### app/api/auth/[...nextauth]/route.ts

```ts
import handler from "@/lib/auth"
export { handler as GET, handler as POST }
```

### lib/db.ts

```ts
export { prisma as db } from '@atlas/database'
export * from '@atlas/database'
```

### lib/auth.ts

```ts
export { authOptions } from '@atlas/auth'
export { default } from '@atlas/auth'
```

### app/providers.tsx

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

### app/globals.css — import از metronic (همان etebar)

```css
@import "tailwindcss";
@import "tw-animate-css";
@source "../../etebar/metronic/components";
@import "../../etebar/metronic/css/config.reui.css";
@import "../../etebar/metronic/css/demos/demo1.css";
@import "../../etebar/metronic/components/keenicons/assets/styles.css";
@import "../../etebar/metronic/css/components/scrollable.css";
```

> ⚠️ **نکته مهم**: مسیرها در `globals.css` نسبت به فایل CSS هستند که در `app/` قرار دارد.
> از `app/` به `etebar/metronic/` مسیر `../../etebar/metronic/` است (نه `../etebar/metronic/`).
> etebar: `@import "../metronic/..."` (چون metronic مستقیم زیر `etebar/` است)
> payroll: `@import "../../etebar/metronic/..."` (چون باید از `app/` به `etebar/` برگردد)

### نکات مهم فاز 4

1. **globals.css و metronic**: payroll باید از `../../etebar/metronic/` import کند — مسیر نسبت به `app/globals.css` است
2. **public/fonts**: فونت‌های Vazirmatn در `apps/etebar/public/fonts/` هستند — payroll باید symlink یا کپی داشته باشد
3. **tailwind.config**: همان config etebar را کپی کن
4. **docker**: `payroll-app` service در `docker-compose.dev.yml` آماده است — فقط `--profile payroll` نیاز دارد
5. **entrypoint.sh**: بدون تغییر — payroll فقط `npm run dev` می‌زند (migration اجرا نمی‌کند)
6. **NEXTAUTH_URL**: در `.env.development` برای payroll باید `http://localhost:3003` باشد (در docker-compose تنظیم شده)
### ✅ فاز 6: رفع باگ‌ها و بهبود UI (کامل شد)

**تغییرات انجام‌شده**:
- `suppressHydrationWarning` به `<body>` در هر دو app اضافه شد (رفع Radix hydration mismatch)
- `'use client'` به `packages/ui/index.ts` اضافه شد (رفع createContext در SSR)
- RTL sidebar fix: `lg:end-0` → `lg:start-0` و `border-e` → `border-s` در هر دو app
- `@layer base { * { @apply border-border; } }` به globals.css هر دو app اضافه شد (رفع border تیره جداول)
- `table.tsx` هر دو app sync با metronic شد (border-border اضافی حذف شد)
- `@source inline(...)` برای button spacing classes در globals.css هر دو app
- `use-sidebar.ts` برای payroll ساخته شد
- Layout payroll با collapse button کامل شد

---

### ✅ فاز ۷: معماری Docker Multi-Container (کامل شد)

**هدف**: تبدیل از دو image سنگین مستقل به یک معماری سبک multi-container

**تغییرات انجام‌شده**:
- `docker/core/Dockerfile` ساخته شد — image پایه مشترک (`atlas-core:dev`) با `node:22-bookworm` + pnpm
- `docker/dev/Dockerfile` بازنویسی شد — هر app فقط از `atlas-core:dev` ارث می‌برد + entrypoint
- `docker/dev/entrypoint.sh` بازنویسی شد — migration/seed فقط توسط etebar، پاک‌سازی `.next/dev` cache
- `docker/.npmrc` اضافه شد — registry برای داخل container به `host.docker.internal:4873` تغییر می‌کند
- `docker-compose.dev.yml` بازنویسی شد — ۵ سرویس: core، etebar، payroll، db، redis
- `node_modules` از host به صورت `:ro` mount می‌شود — بدون نصب مجدد داخل container
- سرویس `core` با healthcheck راه‌اندازی شد — etebar و payroll منتظر healthy شدن core می‌مانند
- اسکریپت‌های `docker:core:build`، `docker:dev:build`، `docker:up`، `docker:down`، `docker:logs` به `package.json` اضافه شد
- imageهای قدیمی پروژه (etebar-app، atlas-platform-etebar-app و...) حذف شدند — ۴۲GB آزاد شد

**مستندات کامل**: [PHASE_06.md](./PHASE_06.md)

**وضعیت نهایی containers**:
```
atlas-core-dev       healthy   (node:22-bookworm + pnpm)
atlas-etebar-dev     running   port 3002
atlas-payroll-dev    running   port 3003
atlas-postgres-dev   healthy   port 5432
atlas-redis-dev      healthy   port 6379
```
