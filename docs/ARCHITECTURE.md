# Architecture

## Folder Structure

```
app/           Next.js App Router pages
components/    Shared UI components
lib/           Utilities (db, auth, utils)
prisma/        DB schema & migrations
packages/core/ Shared business logic
docker/        Dev & prod Dockerfiles
```

## Key Decisions

- **App Router**: layouts, server components, route groups
- **RTL First**: dir="rtl" at root, Vazirmatn font
- **Auth**: JWT sessions via Auth.js v5 Credentials provider
- **DB**: Prisma ORM with PostgreSQL; migrations via `prisma db push`
