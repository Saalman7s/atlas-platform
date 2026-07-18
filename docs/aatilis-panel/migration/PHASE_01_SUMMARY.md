# Phase 1: Setup Infrastructure - تکمیل شد ✅

> یادداشت sync ۱۴۰۵/۰۴/۲۸: این فایل historical است. در نسخه فعلی monorepo پکیج اختصاصی `@aatilis/sms` حذف/استفاده نمی‌شود و SMS.ir از `@atlas/sms` مسیر می‌گیرد. وضعیت فعال در [`../ROADMAP.md`](../ROADMAP.md) و [`../tasks/TASKS.md`](../tasks/TASKS.md) است.

## کارهای انجام شده

### 1. ساختار App
- ✅ ایجاد `apps/aatilis-panel/` با تمام زیرشاخه‌ها
- ✅ کپی کامل فایل‌های src از پروژه قدیم
- ✅ کپی فایل‌های config: next.config.js, tsconfig.json, tailwind.config.ts
- ✅ کپی middleware.ts
- ✅ کپی public/ directory

### 2. Package Configuration
- ✅ ایجاد `apps/aatilis-panel/package.json` با تمام dependencies
- ✅ تنظیم transpilePackages برای workspace packages
- ✅ تنظیم tsconfig.json با path aliases برای monorepo
- ✅ ایجاد .env.example
- ✅ ایجاد .gitignore
- ✅ ایجاد README.md

### 3. Prisma Schema
- ✅ ایجاد `packages/core/database/prisma/aatilis/schema.prisma` (canonical)
- ✅ کپی schema به `apps/aatilis-panel/prisma/schema.prisma` (secondary)
- ✅ تنظیم output path: `@prisma/aatilis-client`
- ✅ تنظیم datasource: `AATILIS_DATABASE_URL`
- ✅ اضافه کردن scripts به `packages/core/database/package.json`:
  - `db:generate:aatilis`
  - `db:push:aatilis`
  - `db:migrate:aatilis`
  - `db:seed:aatilis`
- ✅ Generate Prisma client: `pnpm --filter @atlas/database db:generate:aatilis`

### 4. Workspace Configuration
- ✅ اضافه کردن `packages/aatilis/*` به `pnpm-workspace.yaml`
- ✅ اضافه کردن scripts به root `package.json`:
  - `dev:aatilis`
  - `build:aatilis`

### 5. Shared Packages
ایجاد ساختار اولیه packages در `packages/aatilis/`:
- ✅ `@aatilis/aapanel` - aaPanel API client
- ✅ `@aatilis/iranserver` - IranServer API client
- ✅ `@aatilis/zibal` - Zibal payment gateway
- ✅ `@aatilis/sms` - SMS.ir client
- ✅ `@aatilis/monitoring` - System monitoring

هر پکیج شامل:
- package.json با dependencies
- src/index.ts (placeholder)

### 6. Prisma Client Integration
- ✅ تغییر تمام imports از `@prisma/client` به `@prisma/aatilis-client`
- ✅ به‌روزرسانی `lib/prisma.ts`
- ✅ به‌روزرسانی `lib/db.ts`
- ✅ به‌روزرسانی تمام API routes و services

### 7. Dependencies
- ✅ اضافه کردن dependencies جدید به root `package.json`:
  - NextAuth و adapters
  - Radix UI components
  - Monaco Editor
  - ApexCharts, Recharts
  - date-fns-jalali
  - i18next, react-i18next
  - archiver, ssh2, systeminformation
  - minio, ioredis, nodemailer
  - و سایر dependencies مورد نیاز

### 8. Docker Configuration
- ✅ اضافه کردن سرویس `aatilis-panel` به `docker-compose.dev.yml`
- ✅ تنظیم environment variables:
  - `DATABASE_URL` و `AATILIS_DATABASE_URL`
  - `NEXTAUTH_URL: http://localhost:3005`
  - `REDIS_URL`
  - MinIO config
- ✅ تنظیم volumes و port mapping (3005:3000)
- ✅ تنظیم dependencies: core, db, redis, minio
- ✅ اضافه کردن `aatilis_next_cache` volume

## فایل‌های کلیدی ایجاد شده

```
apps/aatilis-panel/
├── app/                      # کپی کامل از src/app
├── components/               # کپی کامل از src/components
├── config/                   # کپی کامل از src/config
├── css/                      # Metronic CSS
├── hooks/                    # Custom hooks
├── i18n/                     # i18n config و messages
├── layouts/                  # Metronic layouts
├── lib/                      # Utilities و API clients
├── partials/                 # Shared partials
├── providers/                # React providers
├── public/                   # Static assets
├── services/                 # Background services
├── types/                    # TypeScript types
├── utils/                    # Utility functions
├── prisma/schema.prisma      # Secondary schema
├── package.json
├── next.config.js
├── tsconfig.json
├── tailwind.config.ts
├── middleware.ts
├── .env.example
└── README.md

packages/core/database/prisma/aatilis/
└── schema.prisma             # Canonical schema

packages/aatilis/
├── aapanel/
├── iranserver/
├── zibal/
├── sms/
└── monitoring/
```

## تعداد فایل‌های منتقل شده

- **1111 فایل** از پروژه قدیم کپی شد
- شامل: TypeScript, TSX, CSS, JSON files

## Commands برای تست

```bash
# Generate Prisma client
pnpm --filter @atlas/database db:generate:aatilis

# Start dev server (بعد از Phase 2)
pnpm dev:aatilis

# Docker
docker compose -f docker-compose.dev.yml up aatilis-panel -d
```

## نکات مهم

1. **Prisma Client**: از `@prisma/aatilis-client` استفاده می‌شود نه `@prisma/client`
2. **Database**: دیتابیس جدید `aatilis_db` در PostgreSQL مشترک
3. **Port**: 3005 برای aatilis-panel
4. **Metronic**: تمام فایل‌های UI و CSS از پروژه قدیم حفظ شده
5. **i18n**: فارسی، انگلیسی، عربی support
6. **Dependencies**: در root نصب می‌شوند و به app لینک می‌شوند

## مشکلات حل شده

1. ✅ خطای JSON در `packages/core/database/package.json` (کاما گم شده)
2. ✅ تنظیم Prisma output path برای monorepo
3. ✅ تنظیم tsconfig paths برای workspace packages
4. ✅ تنظیم next.config transpilePackages
5. ✅ جایگذاری صحیح سرویس در docker-compose.dev.yml

## آماده برای Phase 2

Phase 1 با موفقیت تکمیل شد. ساختار اولیه app، Prisma schema، workspace configuration، و Docker setup آماده است.

**بعدی**: Phase 2 - Core Migration (layouts, auth, components)
