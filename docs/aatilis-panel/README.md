# Aatilis Panel

پنل مدیریتی که از `/home/saeed/projects/panel` به Atlas Platform monorepo منتقل شده است.

## اجزا

| بخش | مسیر | تکنولوژی | Port |
|-----|------|----------|------|
| اپلیکیشن | `apps/aatilis-panel` | Next.js, Tailwind, Metronic | 3005 |
| Schema | `packages/core/database/prisma/aatilis/` | Prisma (shared) | — |

## Dev Setup

```bash
pnpm install
pnpm --filter @atlas/aatilis-panel dev   # http://localhost:3005
```

**پس از تغییر schema** → راهنمای مشترک: [`docs/core/DATABASE_MIGRATIONS.md`](../core/DATABASE_MIGRATIONS.md) (با `<app>` = `aatilis`)

## مستندات

| فایل | محتوا |
|------|-------|
| [`tasks/TASKS.md`](./tasks/TASKS.md) | وضعیت جاری و تسک بعدی |
| [`migration/`](./migration/) | تاریخچه migration از پروژه قدیمی |
