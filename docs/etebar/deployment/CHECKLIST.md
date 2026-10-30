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

`/` ISR است (`revalidate = 300`). چهار env ی `ETEBAR_LANDING_{NAME,SHORT_NAME,LOGO,SITE_URL}` و `NEXTAUTH_URL`
در زمان **build** خوانده می‌شوند، و `docker/prod/Dockerfile` فقط `NEXT_PUBLIC_API_BASE_URL` و
`NEXT_PUBLIC_PANEL_BASE_DOMAIN` را build-arg می‌دهد ⇒ HTML ی پخته‌شده در اولین بازدید بعد از استقرار می‌تواند
`canonical`/`og:url` ی `http://localhost:3002` داشته باشد تا اولین بازتولید ISR.

قدم استقرار (تصمیم سعید، گزینهٔ «الف»):

```bash
curl -s https://<host>/ > /dev/null && curl -s https://<host>/ > /dev/null
curl -s https://<host>/ | grep -o 'rel="canonical" href="[^"]*"'   # دامنهٔ درست را تأیید کنید
```

**کار بعدی (این بسته انجامش نداد — production دست نخورد):** build-arg کردن این env ها در `docker/prod/Dockerfile`.

## در انتظار سعید پیش از استقرار (ETB-M7)

**env ی پیامک** (شناسهٔ قالب‌ها را سعید در پنل SMS.ir ثبت می‌کند؛ خالی ⇒ پیامک نمی‌رود، فقط لاگ — `apps/etebar/.env.example`):

| env | کاربرد |
|---|---|
| `ETEBAR_SMS_REGISTRATION_REJECTED_TEMPLATE_ID` | رد ثبت‌نام خارج از فهرست (`NAME`, `TENANT`) |
| `ETEBAR_SMS_REGISTRATION_APPROVED_TEMPLATE_ID` | تأیید ثبت‌نام خارج از فهرست (`NAME`, `TENANT`) |
| `ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID` | پس از پرداخت موفق خرید سهم (`NAME`, `AMOUNT`, `QUANTITY`) |
| `ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID` | پس از تأیید عضویت (`NAME`, `QUANTITY`, `TOTAL`, `MEMBERSHIP`) |

**migration های افزایشی** (`prisma migrate deploy` در deploy اجرا می‌شود؛ فقط `CREATE TYPE`/`ADD COLUMN`، بی `DROP`):

- `20261030120000_add_registration_approval` — تأیید ثبت‌نام خارج از فهرست (`registrationApprovalStatus` و فیلدهای هم‌خانواده روی `Personnel`)
- `20261030140000_add_profile_confirmation` — تأیید پروفایل توسط عضو (`Personnel.profileConfirmedAt` و `profileConfirmedHash`؛ گیت پرداخت سهم)

