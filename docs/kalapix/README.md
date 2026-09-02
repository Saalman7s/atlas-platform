# KalaPix — مرور کلی

سرویس مدیریت تصویر محصول برای فروشگاه‌های ووکامرس — پورت کامل از Python 3.12 به TypeScript/NestJS.

## وضعیت

پورت کد تمام است و پروداکشن روی سرور on-prem تعاونی بالاست (داشبورد ۳۰۱۸، api ۴۰۲۰،
worker) — [`deployment/ONPREM.md`](./deployment/ONPREM.md).

جدول فازها عمداً اینجا تکرار نمی‌شود؛ منبع حقیقت یک جاست:
[`ROADMAP.md`](./ROADMAP.md). چک‌لیست باقی‌مانده تا حذف مخزن پایتون هم در انتهای
همان سند است.

## Tech Stack

| لایه | فناوری |
|---|---|
| API | NestJS 11 + BullMQ (`services/kalapix-api`) |
| Worker | NestJS + Playwright (`services/kalapix-worker`) |
| Frontend | Next.js 16 + Metronic (`apps/kalapix`) |
| Database | PostgreSQL 16 + Prisma 7 (driver adapter) |
| Queue | Redis + BullMQ (5 صف با prefix `kalapix:`) |
| Storage | MinIO/S3 (`@atlas/s3`، باکت `kalapix-images`) |
| متن فارسی | `@atlas/persian-text` |
| رمزنگاری | `@atlas/crypto` (AES-256-GCM) |

## ساختار پوشه‌ها

```
services/kalapix-api/      # NestJS — API + صف‌ها
services/kalapix-worker/   # BullMQ Worker + Playwright
apps/kalapix/              # Next.js — داشبورد
packages/core/
  persian-text/            # نرمال‌سازی فارسی + بارکد + فازی
  database/prisma/kalapix/ # اسکیمای canonical (17 مدل)
```

## شروع سریع

```bash
# راه‌اندازی دیتابیس
pnpm --filter @atlas/database db:push:kalapix

# تولید Prisma client
pnpm --filter @atlas/database db:generate:kalapix

# اجرای API در حالت dev
pnpm dev:kalapix-api
```

## مستندات

- **پلن مهاجرت کامل (با تصمیمات معماری)** → [`MIGRATION_PLAN.md`](./MIGRATION_PLAN.md)
- **وضعیت جاری هر فاز** → [`ROADMAP.md`](./ROADMAP.md)
- **تاریخچه تغییرات** → [`CHANGELOG.md`](./CHANGELOG.md)
- **مرجع migrations** → [`../core/DATABASE_MIGRATIONS.md`](../core/DATABASE_MIGRATIONS.md)
