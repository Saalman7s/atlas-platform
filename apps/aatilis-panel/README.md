# Aatilis Panel

پنل مدیریت هاست وردپرس — بخشی از Atlas Platform

## Overview

Aatilis Panel یک سیستم جامع مدیریت هاست وردپرس است که شامل:

- مدیریت کاربران و اشتراک‌ها
- مدیریت سایت‌های وردپرس
- مدیریت دامنه
- مارکت‌پلیس افزونه و طراحی
- پرداخت آنلاین
- پیامک
- مانیتورینگ
- بکاپ اتوماتیک

## Tech Stack

- Next.js 16 (App Router)
- React 19
- TypeScript 6
- Metronic 9.3.4 UI
- Prisma 6 + PostgreSQL
- NextAuth.js 4
- TanStack Query
- Zustand

## Development

```bash
# از root پروژه
pnpm dev:aatilis

# یا مستقیم
cd apps/aatilis-panel
pnpm dev
```

## Database

```bash
# Generate Prisma client
pnpm --filter @atlas/database db:generate:aatilis

# Push schema to dev DB
pnpm --filter @atlas/database db:push:aatilis

# Create migration
pnpm --filter @atlas/database db:migrate:aatilis <name>

# Seed database
pnpm --filter @atlas/database db:seed:aatilis
```

## Environment Variables

Copy `.env.example` to `.env.local` and configure.

## Documentation

See `docs/aatilis-panel/` for detailed documentation.
