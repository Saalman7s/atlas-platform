# Aatilis Panel

پنل مدیریت هاست وردپرس آتیلیس، منتقل‌شده از پروژه مستقل `/home/saeed/projects/panel` به Atlas Platform monorepo.

## اجزا

| بخش | مسیر | تکنولوژی | Port |
|-----|------|----------|------|
| اپلیکیشن | `apps/aatilis-panel` | Next.js 16, React 19, Tailwind 4, Metronic 9.3.4 | 3005 dev / 3016 prod |
| Schema | `packages/core/database/prisma/aatilis/` | Prisma 7 shared schema | — |
| پکیج‌های اختصاصی | `packages/aatilis/*` | aaPanel, IranServer, Zibal, WooCommerce | — |
| Storage | MinIO/S3 | bucket پیش‌فرض `aatilis-assets` | — |

## وضعیت فعلی

اپ در monorepo یکپارچه شده، build/typecheck آن قبلاً پاس شده، دیتابیس `aatilis_db` و Prisma client اختصاصی `@prisma/aatilis-client` دارد، dev compose روی پورت 3005 و production compose با profile `aatilis-panel` روی پورت 3016 تعریف شده است.

نسخه monorepo از پروژه مبدا جلوتر است: endpointهای health، Zibal، WooCommerce webhook، routeهای جزئی user-management، و بخشی از اصلاحات UI/RTL/Jalali در monorepo اضافه شده‌اند. پروژه مبدا فقط مرجع مقایسه برای باقی‌مانده‌هاست، نه منبع کپی مستقیم.

## Dev Setup

```bash
pnpm install
pnpm --filter @atlas/database db:generate:aatilis
pnpm dev:aatilis          # http://localhost:3005
```

Docker dev:

```bash
docker compose -f docker-compose.dev.yml up -d aatilis-panel
```

ورود seed شده:

```text
admin@aatilis.ir
```

رمز در `packages/core/database/prisma/aatilis/seed.ts` تعریف شده است.

## Database

Schema اصلی همیشه اینجاست:

```text
packages/core/database/prisma/aatilis/schema.prisma
```

کپی ثانویه برای studio/local CLI:

```text
apps/aatilis-panel/prisma/schema.prisma
```

دستورات از root:

```bash
pnpm --filter @atlas/database db:generate:aatilis
pnpm --filter @atlas/database db:push:aatilis
pnpm --filter @atlas/database db:migrate:aatilis <migration-name>
pnpm --filter @atlas/database db:seed:aatilis
```

طبق سیاست Prisma 7 پروژه، از `--config prisma.config.aatilis.ts` استفاده می‌شود و به schema datasource url اضافه نکنید.

## Production

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production --profile aatilis-panel up -d
```

سرویس production:

- image: `registry.aatilis.ir/atlas/aatilis-panel:latest`
- container: `atlas-aatilis-panel-prod`
- bind: `127.0.0.1:3016:3000`
- healthcheck: `/api/health`

## مستندات

| فایل | محتوا |
|------|-------|
| [`ROADMAP.md`](./ROADMAP.md) | وضعیت فعلی و اولویت‌های بعدی |
| [`tasks/TASKS.md`](./tasks/TASKS.md) | منبع فعال task برای sessionهای بعدی |
| [`architecture/OVERVIEW.md`](./architecture/OVERVIEW.md) | معماری فعلی داخل monorepo |
| [`features/MODULES.md`](./features/MODULES.md) | وضعیت ماژول‌های محصول |
| [`deployment/CHECKLIST.md`](./deployment/CHECKLIST.md) | چک‌لیست deploy و env |
| [`migration/`](./migration/) | تاریخچه انتقال از پروژه قدیمی |
