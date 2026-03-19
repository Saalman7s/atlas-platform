# اعتبار - سامانه مدیریت اعتبارات

سیستم مدیریت اعتبارات سازمانی

## شروع سریع

```bash
cp .env.example .env.local
docker-compose up -d
pnpm install
pnpm db:push
pnpm dev
```

## Tech Stack

- Next.js 15 (App Router) + TypeScript
- PostgreSQL 16 + Prisma ORM
- Auth.js v5 (JWT)
- Tailwind CSS v4 (RTL)
- Zustand + React Query
- Docker (dev + prod)
