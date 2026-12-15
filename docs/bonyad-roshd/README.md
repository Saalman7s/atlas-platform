# بonyad-roshd — سامانهٔ یکپارچهٔ بنیاد

> ⚠️ **این اپ حذف شد (۱۴۰۵/۰۹/۲۵).** کد یکپارچه‌شدهٔ میزبان/بنیاد در `apps/roshdaneh/bonyad`
> است و اپ عملیاتی `bonyad-roshd.ir` همان `apps/roshdaneh` است. این پوشه فقط سند تاریخی است.

> کدنام `bonyad-roshd` (شناسهٔ ثابت). نام تجاری نهایی هنوز ثبت نشده است.

## معرفی

این اپ tenant یکپارچهٔ بنیاد روی پلتفرم اطلس است. از `apps/mizban` (مرجع multi-tenant)
کپی شده و ماژول محصولی hosting را از `packages/features/hosting` مصرف می‌کند؛ primitiveهای عمومی در core می‌مانند. Metronic (`vendor/metronic`)
هرگز ادیت نمی‌شود.

- **اپ:** `apps/bonyad-roshd` (Next.js 16، تنها اپ فاز ۱ این پایگاه)
- **اسکیما:** `packages/core/database/prisma/bonyad-roshd/` (Client با `PrismaPg`)
- **پورت dev:** `3021` (روی ماشین‌های تیم)

## شروع سریع

```bash
git switch main && git pull && git submodule update --init --recursive
pnpm install --frozen-lockfile
pnpm --filter @atlas/database db:generate:all   # شامل db:generate:bonyad-roshd
pnpm --filter @atlas/bonyad-roshd dev   # پورت ۳۰۲۱
```

## Tech Stack

- Next.js 16 (App Router) + TypeScript
- PostgreSQL + Prisma ORM (adapter `PrismaPg`)
- NextAuth 4 با `@atlas/auth` (JWT) — الگوی `apps/etebar`
- Tailwind CSS v4 (RTL) + Metronic (`vendor/metronic`)
- Zustand + React Query
- Docker (dev + prod) — deploy-kit میزبان

## وضعیت

فازهای زیرساختی ۰ تا ۲ در محیط توسعه آماده‌اند؛ migration عضویت‌ها روی DB توسعه اعمال شده و backfill تأیید شده است. گام دامنه به سند مرجع بنیاد در مخزن عملیات وابسته است. جزئیات فازها در [`ROADMAP.md`](./ROADMAP.md) و [`features/hosting-port.md`](./features/hosting-port.md).

## منبع خواسته‌ها

پلن بنیاد در مخزن عملیات آتیلیس:
`اسناد/فنی/پلتفرم اطلس/1405-09-16-پلن-سامانه-یکپارچه-بنیاد.md`
(در این مخزن نیست — فقط خواندنی.)
```
