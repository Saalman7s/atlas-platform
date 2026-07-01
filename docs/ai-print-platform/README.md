# AI Print Platform

پلتفرم چاپ هوشمند — سفارش چاپ از WooCommerce، پردازش با AI، تحویل فایل TIFF.

---

## اجزا

| بخش | مسیر | تکنولوژی | Port |
|-----|------|----------|------|
| Dashboard | `apps/ai-print` | Next.js 16, Tailwind v4, Metronic | 3014 |
| API | `services/ai-print-api` | NestJS 11, BullMQ, Prisma | 4010 |
| Plugin | `plugins/ai-print-wp` | PHP 8.1 | — |
| Schema | `packages/core/database/prisma/ai-print/` | Prisma (shared) | — |

## Production

- Dashboard: `https://ai.aatilis.ir`
- API: `https://api.ai.aatilis.ir`
- WordPress: `chaapica.ir`
- سرور: `193.151.145.132:2488`

## Dev Setup

```bash
# نصب وابستگی‌ها
pnpm install

# راه‌اندازی سرویس‌های dev (PostgreSQL, Redis, MinIO)
docker compose -f docker-compose.dev.yml up -d db redis minio

# اجرای migration و generate prisma client
pnpm --filter @atlas/database db:generate:ai-print
# یا migrate dev داخل container ai-print-api-dev

# Frontend
pnpm dev:ai-print          # http://localhost:3004

# Backend API
pnpm dev:ai-print-api      # http://localhost:4010
```

**env های لازم برای dev** — از `services/ai-print-api/.env.example` کپی کن:
```bash
cp services/ai-print-api/.env.example services/ai-print-api/.env
# مقدار AI_PRINT_DATABASE_URL را ست کن
```

**پس از تغییر schema:**
```bash
# ۱. migration بساز (داخل dev container)
docker exec atlas-ai-print-api-dev bash -c \
  "cd /app/packages/core/database && \
   pnpm exec prisma migrate dev --schema prisma/ai-print/schema.prisma --name <name>"

# ۲. generate client
pnpm --filter @atlas/database db:generate:ai-print

# ۳. restart
docker restart atlas-ai-print-api-dev
```

---

## مستندات

| فایل | محتوا |
|------|-------|
| [`tasks/TASKS.md`](./tasks/TASKS.md) | همه تسک‌ها و وضعیت |
| [`architecture/OVERVIEW.md`](./architecture/OVERVIEW.md) | معماری، data flow، API endpoints |
| [`deployment/CHECKLIST.md`](./deployment/CHECKLIST.md) | چک‌لیست deploy |
| [`deployment/COMMANDS.md`](./deployment/COMMANDS.md) | دستورات سریع |
| [`features/TENANT_MANAGEMENT.md`](./features/TENANT_MANAGEMENT.md) | مدیریت tenant از UI |
| [`features/PROVIDER_SETTINGS.md`](./features/PROVIDER_SETTINGS.md) | API key اختصاصی per tenant |
