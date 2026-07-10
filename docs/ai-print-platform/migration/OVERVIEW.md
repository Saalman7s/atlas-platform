# پلن یکپارچه‌سازی AI Print Platform در Atlas Platform

## هدف کلی
انتقال پروژه MVP موجود `ai-print-platform` (واقع در `/home/saeed/projects/ai-print-platform`) به داخل monorepo هسته `atlas-platform` به عنوان یک app جدید، با رعایت ساختار و قوانین هسته و بازنویسی کامل Dashboard با Metronic.

## وضعیت فعلی ai-print-platform (MVP)
پروژه‌ای مستقل با monorepo خودش:
- **Backend**: NestJS 11 API Gateway (`apps/api`) — Prisma 7 + PostgreSQL 18
- **Worker**: BullMQ job processor (فعلاً درون api)
- **Dashboard**: Next.js 15 ساده (یک‌صفحه‌ای، بدون Metronic)
- **WP Plugin**: پلاگین وردپرس/ووکامرس (`apps/wp-plugin`)
- **Packages**: `@aipp/core`, `@aipp/ai-providers`, `@aipp/image-pipeline`, `@aipp/prompt-engine`
- **Infrastructure**: Docker Compose (postgres, redis, minio, wordpress)

## ساختار نهایی در Atlas Platform
```
atlas-platform/
├── apps/
│   ├── etebar/                  ← موجود — port 3002
│   ├── payroll/                 ← موجود — port 3003
│   └── ai-print/                ← جدید — Dashboard (Next.js + Metronic) — port 3004
│
├── packages/
│   ├── core/
│   │   ├── database/            ← موجود (Prisma shared)
│   │   ├── auth/                ← موجود (NextAuth shared)
│   │   ├── types/               ← موجود
│   │   ├── config/              ← موجود
│   │   ├── ui/                  ← موجود (@atlas/ui — Metronic components)
│   │   ├── nestjs/              ← جدید — @atlas/nestjs (NestJS shared framework)
│   │   ├── s3/                  ← جدید — @atlas/s3 (MinIO/S3 shared client)
│   │   └── wp/                  ← جدید — @atlas/wp (WordPress integration shared)
│   │
│   └── ai-print/                ← جدید — shared packages
│       ├── core/                ← @aipp/core (types, constants)
│       ├── ai-providers/        ← @aipp/ai-providers
│       ├── image-pipeline/      ← @aipp/image-pipeline
│       └── prompt-engine/       ← @aipp/prompt-engine
│
├── vendor/
│   └── metronic/                ← قالب مرجع UI
│
├── services/
│   └── ai-print-api/            ← جدید — NestJS API (port 4010)
│       ├── prisma/              ← schema مستقل (DB `aip_db` در atlas PostgreSQL)
│       └── src/                 ← ماژول‌های NestJS
│
├── plugins/
│   └── ai-print-wp/            ← جدید — WordPress plugin (PHP)
│
└── docker-compose.dev.yml           ← سرویس‌های مشترک هسته + سرویس‌های app
```

## نکات معماری مهم

### ۱. یک PostgreSQL مشترک — دیتابیس‌های مجزا
- **atlas PostgreSQL** (`atlas-postgres-dev` port 5432): یک instance مشترک
- **atlas DB** (`atlas`): دیتابیس etebar, payroll — Prisma از `@atlas/database`
- **aip_db** (`aip_db`): دیتابیس ai-print — Prisma مستقل در `services/ai-print-api/prisma/`
- هر دو دیتابیس روی **همان PostgreSQL instance** (port 5432) هستند
- فقط یک DB جدید (`aip_db`) در postgres موجود ایجاد می‌شود
- Connection string: `postgresql://atlas:atlas@db:5432/aip_db`

### ۲. Redis مشترک
- **atlas Redis** (`atlas-redis-dev` port 6379): مشترک بین همه app ها
- BullMQ برای ai-print از همین Redis استفاده می‌کند
- Queue names با prefix `aipp:` از queue های دیگر جدا می‌شوند

### ۳. MinIO/S3 به عنوان سرویس مشترک هسته
- **atlas MinIO** (`atlas-minio-dev`): سرویس object storage مشترک هسته
- MinIO API (port 9000): **فقط داخلی** — بدون port روی host، از طریق شبکه Docker
- MinIO Console (port 9001): روی host **9011** — برای مدیریت فایل‌ها در مرورگر
- هر app bucket مجزای خودش را دارد (مثلاً `aip-assets`)
- پکیج مشترک `@atlas/s3` در `packages/core/s3/` برای همه app ها

### ۴. WordPress به عنوان سرویس مشترک هسته
- **atlas WordPress** (`atlas-wordpress-dev`): سرویس وردپرس مشترک
- Port: **8090** (host) → 80 (container)
- پکیج مشترک `@atlas/wp` در `packages/core/wp/` برای integration
- هر app می‌تواند plugin مجزای خودش را داشته باشد

### ۵. NestJS به عنوان پکیج مشترک و ماژولار
- **`@atlas/nestjs`** در `packages/core/nestjs/`: فریمورک مشترک NestJS
- شامل: base modules, guards, interceptors, common utilities
- هر app از NestJS مثل `ai-print-api` از این پکیج مشترک استفاده می‌کند
- ماژول‌های مشترک: StructuredLogger, RateLimit, HealthCheck base, etc.
- app های بعدی هم می‌توانند از `@atlas/nestjs` استفاده کنند

### ۶. دو Backend متفاوت
- **etebar/payroll**: Next.js API Routes — از `@atlas/database` و `@atlas/auth`
- **ai-print API**: NestJS standalone service — Prisma مستقل، auth با Bearer token tenant
- Dashboard فقط Next.js فرانت‌اند است که به NestJS API وصل می‌شود

### ۷. Dashboard با Metronic
- Dashboard فعلی (یک‌صفحه‌ای ساده) کاملاً بازنویسی می‌شود
- از layout و کامپوننت‌های `vendor/metronic/` و `@atlas/ui` استفاده می‌شود
- auth با NextAuth (مثل etebar/payroll) — برای ادمین‌ها
- ارتباط با backend از طریق REST API به `ai-print-api`

### ۸. Worker درون API
- Worker فعلاً به صورت in-process درون NestJS API اجرا می‌شود (BullMQ)
- در فاز بعدی می‌تواند به container جداگانه منتقل شود

---

## فازهای اجرایی

### فاز 1: ساختار و Skeleton در Atlas Platform
**مدت زمان تخمینی**: 1 روز

**تسک‌های کلیدی**:
- ایجاد `services/ai-print-api/` با NestJS skeleton
- ایجاد `packages/ai-print/` با 4 sub-package
- ایجاد `apps/ai-print/` با Next.js skeleton (Metronic layout)
- ایجاد `packages/core/nestjs/` — پکیج مشترک NestJS (`@atlas/nestjs`)
- ایجاد `packages/core/s3/` — پکیج مشترک S3/MinIO (`@atlas/s3`)
- ایجاد `packages/core/wp/` — پکیج مشترک WordPress (`@atlas/wp`)
- ایجاد `plugins/ai-print-wp/`
- آپدیت `pnpm-workspace.yaml`
- آپدیت `docker-compose.dev.yml` (سرویس‌های مشترک: MinIO, WordPress + سرویس app: ai-print-api)
- ایجاد دیتابیس `aip_db` در atlas PostgreSQL

**خروجی**: ساختار پوشه‌ها آماده، dev server بالا می‌آید

**مستندات**: `PHASE_01.md`

---

### فاز 2: انتقال Backend (NestJS API)
**مدت زمان تخمینی**: 2-3 روز

**تسک‌های کلیدی**:
- انتقال Prisma schema و migrations به `services/ai-print-api/prisma/`
- استخراج ماژول‌های مشترک NestJS به `packages/core/nestjs/`
- انتقال ماژول‌های NestJS (auth, orders, jobs, storage, ai, pricing, health, dashboard, wp)
- استخراج MinIO client به `packages/core/s3/`
- انتقال و تنظیم packages (`@aipp/*`)
- تنظیم environment variables
- تست API endpoints

**خروجی**: NestJS API کامل در atlas-platform اجرا می‌شود

**مستندات**: `PHASE_02.md`

---

### فاز 3: Worker، Queue و AI Pipeline
**مدت زمان تخمینی**: 1-2 روز

**تسک‌های کلیدی**:
- تنظیم BullMQ با Redis مشترک atlas (prefix `aipp:`)
- انتقال job-worker.service.ts با وابستگی‌ها
- تنظیم MinIO service از `@atlas/s3`
- تست end-to-end: upload → order → process → preview
- تنظیم DLQ و retry logic

**خروجی**: Pipeline پردازش تصویر کامل کار می‌کند

**مستندات**: `PHASE_03.md`

---

### فاز 4: Dashboard با Metronic (بخش ۱ تا ۳)
**مدت زمان تخمینی**: 3-4 روز

**تسک‌های کلیدی**:
- Layout کامل Metronic (sidebar, header, footer, providers)
- Auth با NextAuth (ادمین‌ها)
- داشبورد اصلی (KPI cards, charts)
- مدیریت سفارشات و jobs
- فرم آپلود و ثبت سفارش
- مدیریت tenants و provider health
- متریکس و مانیتورینگ

**خروجی**: Dashboard کامل با Metronic

**مستندات**: `PHASE_04_01.md`, `PHASE_04_02.md`, `PHASE_04_03.md`

---

### فاز 5: WordPress Plugin
**مدت زمان تخمینی**: 1 روز

**تسک‌های کلیدی**:
- انتقال plugin به `plugins/ai-print-wp/`
- استخراج WordPress shared utilities به `packages/core/wp/`
- تنظیم WooCommerce hooks
- تست ارتباط plugin با API

**خروجی**: WordPress plugin کامل و متصل به API

**مستندات**: `PHASE_05.md`

---

### فاز 6: Docker، Deployment و QA
**مدت زمان تخمینی**: 1-2 روز

**تسک‌های کلیدی**:
- Dockerfile‌های production
- Docker Compose نهایی
- تست integration کامل
- مستندات deployment

**خروجی**: آماده deploy روی سرور

**مستندات**: `PHASE_06.md`

---

## قوانین کدنویسی برای Agent

### قوانین NestJS (services/):
- **هیچ `any` استفاده نشود** — همیشه type صریح
- **هیچ `console.log` استفاده نشود** — فقط `Logger` از `@nestjs/common`
- **نام فایل‌ها kebab-case** (مثلاً `job-worker.service.ts`)
- **DTOها با `class-validator`** — هر فیلد decorator مناسب
- **Controllerها با prefix `api/v1/`** (مثلاً `@Controller('api/v1/orders')`)
- **هر ماژول در پوشه جداگانه** — `*.module.ts`, `*.service.ts`, `*.controller.ts`

### قوانین Next.js Dashboard (apps/):
- **بدون `dependencies` در `package.json`** — همه از root resolve می‌شوند
- **import از Metronic** نسبی از `app/globals.css`
- **auth با NextAuth** از `@atlas/auth`
- **UI از `@atlas/ui`** و `vendor/metronic/`

### قوانین پکیج‌های مشترک (packages/core/):
- **فقط `name`، `version`، `scripts`** در `package.json` — بدون `dependencies`
- **export صحیح** از `index.ts`
- **قابل استفاده مجدد** توسط همه app ها

### ⚠️ حجم خروجی:
- **هر patch حداکثر 1200 توکن**
- فایل‌های بزرگ را به چند patch تقسیم کن

### Port mapping Docker — قانون مهم:
- **سرویس‌های زیرساختی (DB, Redis, MinIO API) port روی host ندارند** — فقط داخلی
- فقط سرویس‌هایی که کاربر مستقیم باهاشون کار می‌کند port روی host می‌گیرند
- ارتباط بین containers فقط از طریق شبکه داخلی Docker (`atlas-network`) و با hostname سرویس (مثلاً `db`, `redis`, `minio`)

### فرمت گزارش بعد از هر تسک:
```
✅ تسک انجام شد: [نام تسک]
📝 تغییرات: [خلاصه تغییرات]
💾 کامیت: [پیام کامیت]
⏭️ تسک بعدی: [نام تسک بعدی]
```

### فرمت کامیت‌ها (Conventional Commits):
- `feat(ai-print): [توضیح]` — ویژگی جدید
- `refactor(ai-print): [توضیح]` — بازسازی کد
- `fix(ai-print): [توضیح]` — رفع باگ
- `chore(ai-print): [توضیح]` — کارهای عمومی
- `docs(ai-print): [توضیح]` — مستندات

**Scope‌های مجاز**: `ai-print`, `ai-print-api`, `ai-print-dashboard`, `ai-print-wp`, `aipp-core`, `aipp-providers`, `aipp-pipeline`, `aipp-prompt`, `atlas-nestjs`, `atlas-s3`, `atlas-wp`

---

## محدودیت‌های فنی مهم برای Agent

### ⚠️ محدودیت حجم خروجی در هر Patch
- **هر patch نباید بیشتر از 1200 توکن خروجی داشته باشد**
- اگر تسکی نیاز به کد بیشتری دارد:
  1. آن را به چند patch کوچک‌تر تقسیم کن
  2. هر patch را جداگانه اجرا کن
  3. در آخر یک بار دیگر کل کد را چک کن
  4. اگر مشکلی بود، با یک patch نهایی اصلاح کن

### ⚠️ resolve کردن packages
- `@aipp/*` packages از `packages/ai-print/` resolve می‌شوند
- `@atlas/*` packages از `packages/core/` resolve می‌شوند
- tsconfig.json و next.config.ts باید هر دو تنظیم شوند

### ⚠️ نکات عملیاتی مهم (بر اساس اجرای واقعی فاز 2)
- برای پایداری install در این پروژه، registry را مستقیم روی `https://mirror-npm.runflare.com/` نگه دارید (`.npmrc` و `docker/.npmrc`)
- `ai-print-api` در startup باید به‌ترتیب `prisma db push` سپس `prisma generate` را اجرا کند، بعد build/run
- برای تست endpointهای guarded، tenant پیش‌فرض زیر باید وجود داشته باشد:
  - `slug: default`
  - `apiToken: dev-token-default`
- در command های `docker-compose.dev.yml` اگر جاوااسکریپت inline شامل `$` بود، باید escape شود (`$$`) تا compose آن را interpolate نکند
- اگر `class-validator`/`class-transformer` نصب نشد، قبل از هر workaround ابتدا mirror/registry را بررسی و sync کنید

### ⚠️ نکات اجرایی تکمیلی (بر اساس اجرای واقعی فاز 3)
- برای BullMQ روی Redis مشترک، حتماً prefix صف را نگه دارید: `QUEUE_PREFIX=aipp` (خروجی کلیدها باید با `aipp:` شروع شود)
- Redis dev برای queue باید `--maxmemory-policy noeviction` باشد؛ `allkeys-lru` باعث ناپایداری Worker می‌شود
- endpointهای عمومی order برای جریان WP/Queue روی `api/v1/orders/*` هستند؛ هر endpoint داخلی جدید را روی مسیر جدا (`api/v1/internal/*`) تعریف کن تا route collision رخ ندهد
- مسیر golden test فاز 3 برای Agentها: `health/ready → orders/upload → orders → orders/:id → orders/:id/release → jobs/:id`
- خروجی E2E معتبر است وقتی:
  - وضعیت سفارش `PREVIEW_READY` سپس `PRINT_READY` شود
  - وضعیت job برابر `COMPLETED` شود
  - فایل‌های `PREVIEW` و `PRINT_READY` در MinIO ثبت شده باشند

### ⚠️ نکات اجرایی تکمیلی (بر اساس اجرای واقعی فاز 4 + رفع ناسازگاری auth)
- dashboard `apps/ai-print` برای مصرف API از proxy داخلی `app/api/aipp/[...path]` استفاده می‌کند و این proxy فقط با session معتبر NextAuth قابل استفاده است.
- برای اجرای dashboard داخل Docker، این env ها باید روی سرویس `ai-print` تنظیم باشند:
  - `AIPP_API_BASE_URL=http://ai-print-api:4010`
  - `AIPP_API_TOKEN=dev-token-default`
- برای جلوگیری از خطای Turbopack در monorepo، `apps/ai-print/next.config.ts` باید `turbopack.root` را به workspace root تنظیم کند.
- در `packages/core/auth` typeها از `@prisma/client` مستقیم decouple شده‌اند (`AtlasRole` و user shape داخلی) تا تداخل Prisma client بین atlas DB و aip DB باعث شکست build نشود.
- در توسعه فازهای بعدی، برای auth/rbac به‌جای type import از `@prisma/client` از typeهای `@atlas/auth` استفاده شود.

### ⚠️ تست قبل از commit
- بعد از هر تغییر مهم، build بزن: `pnpm --filter <name> build`
- اگر TypeScript خطا داد، ابتدا type error‌ها را حل کن
- container لاگ بررسی کن: `docker compose logs <service> --tail=30`

---

## الگوهای مرجع از پروژه اصلی

### tsconfig.json — برای Dashboard (apps/ai-print)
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
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules", ".next"]
}
```

### package.json — برای Dashboard (فقط name و scripts)
```json
{
  "name": "@atlas/ai-print",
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

> ⚠️ **هیچ `dependencies` در package.json app Dashboard نباشد** — همه چیز از `node_modules` روت resolve می‌شود

### next.config.ts — برای Dashboard
```ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  transpilePackages: ['@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config', '@atlas/ui'],
};

export default nextConfig;
```

### globals.css — import از metronic
```css
@import "tailwindcss";
@import "tw-animate-css";
@source "../../etebar/metronic/components";
@import "../../etebar/metronic/css/config.reui.css";
@import "../../etebar/metronic/css/demos/demo1.css";
@import "../../etebar/metronic/components/keenicons/assets/styles.css";
@import "../../etebar/metronic/css/components/scrollable.css";
```

> ⚠️ مسیرها نسبت به `app/globals.css` هستند. از `app/` باید به `etebar/metronic/` برسد:
> `../../etebar/metronic/...` (مانند payroll)

### lib/db.ts — اگر نیاز به atlas database بود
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

---

## Technology Stack

| Layer | Tech | Version |
|-------|------|---------|
| Dashboard | Next.js 16 + React 19 + Tailwind 4 + Metronic | latest |
| API | NestJS 11 | latest |
| ORM (API) | Prisma 7 + driver adapter (`@prisma/adapter-pg`), datasource URL in `prisma.config.ts` | `*` (always latest — see `AGENTS.md`) |
| Database | PostgreSQL 18 (مشترک — DB مجزا) | latest |
| Queue | BullMQ 5 | latest |
| Queue Backend | Redis 7 (مشترک) | latest |
| Object Storage | MinIO (مشترک هسته) | latest |
| Image Processing | Sharp + ImageMagick | latest |
| WordPress | WordPress (مشترک هسته) | latest |
| WP Plugin | PHP 8.2+ | — |
| Runtime | Node.js 22 | LTS |
| Package Manager | pnpm 10 | latest |

---

## پورت‌های Development (نهایی)

| Service | Port | توضیح |
|---------|------|-------|
| **سرویس‌های با port روی host (کاربر مستقیم):** | | |
| etebar Dashboard | 3002 | موجود — Next.js |
| payroll Dashboard | 3003 | موجود — Next.js |
| **ai-print Dashboard** | **3004** | **جدید** — Next.js |
| **ai-print NestJS API** | **4010** | **جدید** — Dashboard از host بهش وصل میشه |
| **atlas MinIO Console** | **9011** | **جدید** — مدیریت فایل‌ها در مرورگر |
| **atlas WordPress** | **8090** | **جدید** — تست plugin در مرورگر |
| | | |
| **سرویس‌های داخلی (بدون port روی host):** | | |
| atlas PostgreSQL | ـ (داخلی 5432) | موجود — DB `aip_db` اینجا ایجاد می‌شود |
| atlas Redis | ـ (داخلی 6379) | موجود — مشترک (queue prefix `aipp:`) |
| atlas MinIO API | ـ (داخلی 9000) | جدید — فقط containers بهش دسترسی دارند |

> ⚠️ **هیچ PostgreSQL یا Redis جداگانه‌ای نیاز نیست** — فقط یک DB جدید (`aip_db`) در همان instance ایجاد می‌شود.
> ⚠️ **سرویس‌های زیرساختی port روی host ندارند** — ارتباط فقط از طریق شبکه داخلی Docker.
> MinIO و WordPress سرویس‌های مشترک هسته هستند و app های دیگر هم می‌توانند استفاده کنند.

---

## پکیج‌های مشترک جدید هسته

### `@atlas/nestjs` (`packages/core/nestjs/`)
فریمورک مشترک NestJS برای همه سرویس‌های backend:
- `StructuredLoggerService` — لاگر ساختاریافته
- `createRateLimitMiddleware` — middleware محدودیت نرخ
- `HealthCheckBase` — base class برای health checks
- NestJS common guards, interceptors, pipes
- هر app NestJS جدید از این پکیج استفاده می‌کند

### `@atlas/s3` (`packages/core/s3/`)
کلاینت مشترک MinIO/S3 برای همه app ها:
- `S3Service` — upload, download, presigned URL, health check
- تنظیمات bucket per app
- هم NestJS و هم Next.js app ها می‌توانند استفاده کنند

### `@atlas/wp` (`packages/core/wp/`)
ابزارهای مشترک WordPress integration:
- Webhook utilities (HMAC signature)
- WP REST API client base
- Plugin registration helpers
- هر app می‌تواند plugin مجزا داشته باشد

---

## نکات تکمیلی مرجع (پس از اجرای واقعی فاز 5 و 6)

### ۱) جمع‌بندی تطبیق با پروژه قدیم `ai-print-platform`
- تمام فایل‌های `apps/api/src` از پروژه قدیم به `services/ai-print-api/src` منتقل/بازآرایی شده‌اند (Worker به‌صورت in-process داخل API اجرا می‌شود).
- تمام فایل‌های `apps/wp-plugin` به `plugins/ai-print-wp` منتقل شده‌اند و روی API جدید `api/v1/orders/*` هم‌راستا شده‌اند.
- تمام پکیج‌های `packages/{core,ai-providers,image-pipeline,prompt-engine}` به `packages/ai-print/*` منتقل شده‌اند.
- اسکریپت‌های QA/ops پروژه قدیم به این مسیر منتقل شده‌اند:
  - `services/ai-print-api/scripts/smoke-e2e.sh`
  - `services/ai-print-api/scripts/golden-image-check.js`
  - `services/ai-print-api/scripts/postgres-backup.sh`
  - `services/ai-print-api/scripts/postgres-restore.sh`
- در نتیجه، پروژه قدیم صرفاً نقش آرشیو/تاریخی دارد و برای اجرای عملیاتی لازم نیست.

### ۲) نکات اجرایی WordPress که حتماً باید رعایت شوند
- WordPress باید به **MariaDB** وصل باشد (نه PostgreSQL).
- تنظیم dev/prod نهایی:
  - `wordpress-db` (MariaDB)
  - `wordpress` (port 8090)
- مقدار پیش‌فرض API URL در plugin برای اجرای داخل Docker:
  - `http://ai-print-api:4010`
- برای اجرای از host/local:
  - `http://localhost:4010`

### ۳) نکات deployment که در عمل حیاتی هستند
- در production حتماً compose را با env-file اجرا کنید:
  - `docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build`
- برای ai-print-api علاوه بر OpenAI/Gemini، متغیرهای GapGPT هم در `.env.production` تعریف شوند:
  - `GAPGPT_API_KEY`, `GAPGPT_BASE_URL`, `GAPGPT_BASE_URLS`, `GAPGPT_MODEL`, `GAPGPT_IMAGE_SIZE`, `GAPGPT_TIMEOUT_MS`
- برای health و QA:
  - `GET /api/v1/health/live`
  - `GET /api/v1/health/ready`
  - اسکریپت smoke: `services/ai-print-api/scripts/smoke-e2e.sh`

### ۴) نکته امنیتی webhook
- امضای webhook با هدر `X-AIPP-Signature` و HMAC-SHA256 انجام می‌شود.
- verifier پلاگین علاوه بر امضای hex خام، قالب `sha256=<hex>` را هم پشتیبانی می‌کند.

---

## نکات کلی فاز ۵ و ۶ (مرجع آینده)

### فاز ۵ — WordPress Plugin

#### معماری اتصال Plugin به API
- Plugin از `http://ai-print-api:4010` (داخل Docker) یا `http://localhost:4010` (local) به API وصل می‌شود
- هیچ auth مستقیمی بین WP و Next.js نیست — فقط از طریق NestJS API
- تست اتصال ابتدا روی `GET /api/v1/health/live` انجام می‌شود (بدون نیاز به token)

#### امنیت Webhook
- امضا با `X-AIPP-Signature` هدر و HMAC-SHA256
- هر دو فرمت `<hex>` و `sha256=<hex>` پشتیبانی می‌شوند
- secret در هر دو طرف (plugin settings و `WEBHOOK_SECRET` در api) باید یکسان باشد
- utility مشترک `@atlas/wp` برای sign/verify در `packages/core/wp/src/index.ts`

#### WooCommerce Events
- سه رویداد برای release HQ هندل می‌شوند:
  - `woocommerce_payment_complete`
  - `woocommerce_order_status_processing`
  - `woocommerce_order_status_completed`

---

### فاز ۶ — Docker و Deployment

#### ساختار Multi-stage Dockerfile (ai-print-api)
- Stage 1 (`deps`): نصب dependencies با pnpm
- Stage 2 (`builder`): build پکیج‌های `@aipp/*` و `@atlas/wp`، سپس `prisma generate` و build api
- Stage 3 (`runner`): فقط `dist/`, `node_modules` (pruned via `pnpm deploy`), `prisma/`
- نتیجه: image بسیار کوچک‌تر نسبت به کپی کامل workspace

#### ترتیب صحیح startup در production
```
db (postgres) → redis → minio → ai-print-api → ai-print (dashboard)
wordpress-db (mariadb) → wordpress
```
- `ai-print-api` قبل از start، `prisma migrate deploy` اجرا می‌کند
- `ai-print` (Next.js) به `ai-print-api` وابسته است (healthcheck)

#### متغیرهای محیطی حیاتی production
```
# Database
AIP_DATABASE_URL=postgresql://atlas:PASSWORD@db:5432/aip_db
ETEBAR_DATABASE_URL=postgresql://atlas:PASSWORD@db:5432/etebar_db
PAYROLL_DATABASE_URL=postgresql://atlas:PASSWORD@db:5432/payroll_db

# Auth
NEXTAUTH_SECRET=<64-char-random>

# AI Providers
OPENAI_API_KEY=...
GEMINI_API_KEY=...
GAPGPT_API_KEY=...
GAPGPT_BASE_URL=...

# MinIO
MINIO_ROOT_USER=...
MINIO_ROOT_PASSWORD=...

# Redis
REDIS_PASSWORD=...

# Webhook
WEBHOOK_SECRET=...
```

#### Reverse Proxy (production)
- دامنه‌ها در `.env.production` تنظیم می‌شوند:
  - `ETEBAR_NEXTAUTH_URL`, `PAYROLL_NEXTAUTH_URL`, `AIPRINT_NEXTAUTH_URL`
  - `AIPRINT_PUBLIC_API_BASE_URL`
- پورت‌های داخلی (3002-3004, 4010, 8090, 9011) در production بسته‌اند

#### Backup
- اسکریپت مرکزی: `scripts/backup-all.sh`
- restore: `scripts/restore.sh`
- cron setup: `scripts/setup-cron.sh`
- backup هر سه دیتابیس جداگانه dump می‌شوند

#### CI/CD با Gitea
- workflow: `.gitea/workflows/deploy.yml`
- راهنمای setup: `docs/core/GITEA_SETUP.md`
- flow: push to main → build → SSH deploy به سرور

---

## وضعیت نهایی پروژه قدیم (`ai-print-platform`)
پروژه قدیم در `/home/saeed/projects/ai-print-platform` کاملاً منسوخ است:
- تمام `apps/api/src` → `services/ai-print-api/src`
- تمام `apps/wp-plugin` → `plugins/ai-print-wp`
- تمام `packages/*` → `packages/ai-print/*`
- migrations → `services/ai-print-api/prisma/migrations`
- اسکریپت‌های ops → `services/ai-print-api/scripts/` و `scripts/`
- پروژه قدیم فقط نقش آرشیو دارد و نباید اجرا شود
