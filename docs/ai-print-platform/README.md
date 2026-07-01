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

## مستندات

| فایل | محتوا |
|------|-------|
| [`tasks/TASKS.md`](./tasks/TASKS.md) | همه تسک‌ها و وضعیت |
| [`architecture/OVERVIEW.md`](./architecture/OVERVIEW.md) | معماری، data flow، API endpoints |
| [`deployment/CHECKLIST.md`](./deployment/CHECKLIST.md) | چک‌لیست deploy |
| [`deployment/COMMANDS.md`](./deployment/COMMANDS.md) | دستورات سریع |
| [`features/TENANT_MANAGEMENT.md`](./features/TENANT_MANAGEMENT.md) | مدیریت tenant از UI |
| [`features/PROVIDER_SETTINGS.md`](./features/PROVIDER_SETTINGS.md) | API key اختصاصی per tenant |
