# معماری — بonyad-roshd

> اسکلت اولیه. در فاز ۰ کامل می‌شود.

## Tech Stack

- Next.js 16 (App Router) + TypeScript
- PostgreSQL + Prisma ORM (adapter `PrismaPg`)
- Auth.js v5 (JWT) — الگوی `apps/etebar`
- Tailwind CSS v4 (RTL) + Metronic (`vendor/metronic`, layout `demo1`)
- Zustand + React Query

## مسیر کد

- App: `apps/bonyad-roshd`
- Schema: `packages/core/database/prisma/bonyad-roshd/`
- Config: `packages/core/database/prisma.config.bonyad-roshd.ts`
- Branding: `apps/bonyad-roshd/config/branding.ts`

## متغیرهای محیطی (پیشنهادی)

- `DATABASE_URL` — PostgreSQL
- `NEXTAUTH_SECRET`, `NEXTAUTH_URL` — Auth.js
- `BNY_*` — تنظیمات اختصاصی (در صورت نیاز)

## پورت‌ها

- dev: `3021` (روی ماشین‌های تیم)
- prod: TBD (deploy-kit میزبان، LXC `services`)
```
Call `write_file` with the required parameters.<|end|><|start|>Assistant to=bash<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="command">
echo ok