# Deployment

## Dev

```bash
docker-compose up -d
pnpm dev
```

## Prod

```bash
cp .env.example .env.local  # fill real values
docker-compose -f docker-compose.prod.yml up -d --build
```

## Production Script

Production deploys are run on the server from the repository root:

```bash
./scripts/deploy.sh
```

The script pulls the latest images, runs Prisma migrations inside the production
containers, then recreates the services. The Next.js production images include
the Prisma CLI explicitly because Next standalone output does not copy build
tools automatically.

## Required Env Vars

| Variable         | Description              |
|------------------|--------------------------|
| DATABASE_URL     | PostgreSQL connection URL |
| NEXTAUTH_SECRET  | Random secret (min 32 chars) |
| NEXTAUTH_URL     | App public URL           |
| REDIS_URL        | Redis connection URL     |
| POSTGRES_USER    | DB username (prod only)  |
| POSTGRES_PASSWORD| DB password (prod only)  |
