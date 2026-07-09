# میزبان (Mizban)

سامانه‌ی چندمستأجره (Multi-Tenant) برای مدیریت اسکان و میزبانی — مسجد، حسینیه، هتل، مهمانسرا، موکب اربعین.

## اجزا

| بخش | مسیر | تکنولوژی | Port |
|-----|------|----------|------|
| اپلیکیشن | `apps/mizban` | Next.js, Tailwind, Metronic | 3006 (dev) / 3015 (docker) |
| Schema | `packages/core/database/prisma/mizban/` | Prisma (shared) | — |

## Dev Setup

```bash
pnpm install
pnpm dev:mizban          # http://localhost:3006
```

**پس از تغییر schema** → راهنمای مشترک: [`docs/core/DATABASE_MIGRATIONS.md`](../core/DATABASE_MIGRATIONS.md) (با `<app>` = `mizban`)

## استقرار

مِیزبان از دو مسیر قابل استقرار است:

- **روی زیرساخت مشترک SaaS اطلس** (همان سرور etebar/payroll): `docker-compose.prod.yml --profile mizban` در ریشه‌ی مونوریپو — نیازی به فایل جدا ندارد، فقط `db` مشترک لازم است (Redis/MinIO لازم نیست).
- **مستقل روی سرور مشتری (on-prem/آفلاین)**: بسته‌ی خودکفا با image آماده از `registry.aatilis.ir` → [`deployment/deploy-kit/`](./deployment/deploy-kit/) (همان تعریف سرویس، فقط بدون Compose profile و بدون وابستگی به زیرساخت مشترک)

## مستندات

| فایل | محتوا |
|------|-------|
| [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md) | مرجع نهایی معماری، مدل داده، قواعد کسب‌وکار |
| [`tasks/TASKS.md`](./tasks/TASKS.md) | تسک‌های MVP |
| [`deployment/CHECKLIST.md`](./deployment/CHECKLIST.md) | چک‌لیست استقرار |
| [`deployment/deploy-kit/`](./deployment/deploy-kit/) | ابزار native deployment (docker-compose, backup/restore) |
| [`features/GATE_TEMP_EXIT_AND_MEALS.md`](./features/GATE_TEMP_EXIT_AND_MEALS.md) | خروج موقت و وعده‌های غذایی |
| [`features/GUEST_STATUS_REGISTRATION.md`](./features/GUEST_STATUS_REGISTRATION.md) | ثبت وضعیت مهمان |
