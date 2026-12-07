# بonyad-roshd — سامانهٔ یکپارچهٔ بنیاد

> کدنام `bonyad-roshd` (شناسهٔ ثابت). نام تجاری نهایی هنوز ثبت نشده است.

## معرفی

این اپ **tenant** یکپارچهٔ بنیاد روی پلتفرم اطلس است. از `apps/mizban` (مرجع multi-tenant)
کپی می‌شود و ماژول hosting را از `packages/core/*` مصرف می‌کند. Metronic (`vendor/metronic`)
هرگز ادیت نمی‌شود.

- **اپ:** `apps/bonyad-roshd` (Next.js 16، تنها اپ فاز ۱ این پایگاه)
- **اسکیما:** `packages/core/database/prisma/bonyad-roshd/` (Client با `PrismaPg`)
- **پورت dev پیشنهادی:** TBD (آزاد بعدی `3021` طبق `CHECKLIST.md` هسته)

## شروع سریع

```bash
git switch main && git pull && git submodule update --init --recursive
pnpm install --frozen-lockfile
pnpm --filter @atlas/database db:generate:all   # شامل db:generate:bonyad-roshd
pnpm --filter @atlas/bonyad-roshd dev
```

## Tech Stack

- Next.js 16 (App Router) + TypeScript
- PostgreSQL + Prisma ORM (adapter `PrismaPg`)
- Auth.js v5 (JWT) — الگوی `apps/etebar`
- Tailwind CSS v4 (RTL) + Metronic (`vendor/metronic`)
- Zustand + React Query
- Docker (dev + prod) — deploy-kit میزبان

## وضعیت

فاز ۰ (اسکلت) — در جریان. جزئیات فازها در [`ROADMAP.md`](./ROADMAP.md).

## منبع خواسته‌ها

پلن بنیاد در مخزن عملیات آتیلیس:
`اسناد/فنی/پلتفرم اطلس/1405-09-16-پلن-سامانه-یکپارچه-بنیاد.md`
(در این مخزن نیست — فقط خواندنی.)
```
Call `write_file` with the required parameters.<|end|><|start|>Assistant to=bash<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="command">
echo ok