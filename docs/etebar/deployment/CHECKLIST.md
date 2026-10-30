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


## لندینگ ISR و env ی زمان build

`config/landing.ts` چهار env ی `ETEBAR_LANDING_{NAME,SHORT_NAME,LOGO,SITE_URL}` و `NEXTAUTH_URL` را در زمان **build** می‌خواند، و `docker/prod/Dockerfile` فقط `NEXT_PUBLIC_API_BASE_URL` و `NEXT_PUBLIC_PANEL_BASE_DOMAIN` را build-arg می‌دهد. پس HTML پخته‌شده در اولین بازدید بعد از استقرار می‌تواند `canonical`/`og:url` ی `http://localhost:3002` داشته باشد تا اولین بازتولید ISR (`revalidate = 300`).

قدم استقرار (بعد از هر استقرار):

```bash
curl -s https://<host>/ > /dev/null
curl -s https://<host>/ > /dev/null
curl -s https://<host>/ | grep -o 'rel="canonical" href="[^"]*"'   # دامنهٔ درست را تأیید کن
```

کار بعدی (این بسته انجامش نداد — production دست نخورد): build-arg کردن این env ها در `docker/prod/Dockerfile`.
