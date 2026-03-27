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

## Required Env Vars

| Variable         | Description              |
|------------------|--------------------------|
| DATABASE_URL     | PostgreSQL connection URL |
| NEXTAUTH_SECRET  | Random secret (min 32 chars) |
| NEXTAUTH_URL     | App public URL           |
| REDIS_URL        | Redis connection URL     |
| POSTGRES_USER    | DB username (prod only)  |
| POSTGRES_PASSWORD| DB password (prod only)  |
