# بازار (`apps/bazaar`)

سامانهٔ فروش و صندوق (POS) چندمستأجری — بخشی از مونوریپوی اطلس.

## چرا وجود دارد

محرک اولیه ثبت و فروش محصولات یک نمایشگاه بود، ولی هدف از روز اول گسترده‌تر بوده:
یک **پکیج هستهٔ فروش** که به مشتریان دیگر هم ارائه شود. `vakil-yar` و `etebar` هم در
آینده حالت فروشگاهی می‌خواهند. به همین دلیل چندمستأجری از ابتدا واقعی طراحی شده
(`Organization` با کلید خارجی)، نه به‌صورت stub.

## Tech stack

| لایه | فناوری |
|---|---|
| فرانت‌اند و API | Next.js 16 (App Router)، route handlerها مستقیم به Prisma |
| UI | Metronic از راه `@atlas/ui` — RTL، تاریخ جلالی با `@atlas/persian-date` |
| دیتابیس | PostgreSQL + Prisma 7 (`bazaar_db`) |
| احراز هویت | NextAuth از راه `@atlas/auth` |

برخلاف `kalapix`، سرویس API جدا ندارد — منطق در route handlerهای همین اپ است.
الگوی مرجع برای کپی: `apps/etebar` و `apps/mizban`.

## شروع سریع

```bash
pnpm dev:bazaar                                   # روی پورت ۳۰۰۷
docker compose -f docker-compose.dev.yml up -d bazaar
```

⚠️ بعد از هر تغییر در `package.json` باید روی **هاست** `pnpm install` بزنی — کانتینر
`node_modules` هاست را mount می‌کند. جزئیات و دو تلهٔ دیگر در
[`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md).

## دیتابیس

```bash
pnpm --filter @atlas/database db:generate:bazaar
pnpm --filter @atlas/database db:migrate:bazaar <migration-name>
```

اسکیمای canonical: `packages/core/database/prisma/bazaar/schema.prisma`
(کپی app-local در `apps/bazaar/prisma/schema.prisma` باید sync بماند).

## وضعیت

→ [`ROADMAP.md`](./ROADMAP.md)
