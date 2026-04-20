# Atlas Platform — Monorepo

پلتفرم یکپارچه مبتنی بر pnpm workspace شامل سه اپلیکیشن Next.js و یک سرویس NestJS API برای مدیریت اعتبارات، فیش حقوقی و چاپ هوشمند.

| اپلیکیشن | توضیح | دامنه production |
|---|---|---|
| **etebar** | سامانه مدیریت اعتبارات | `etebar.tavonigas.ir` |
| **payroll** | سامانه فیش حقوقی | `pars-hoonam.ir` |
| **ai-print** | پلتفرم چاپ هوشمند (Next.js) | `ai.aatilis.ir` |
| **ai-print-api** | سرویس AI چاپ (NestJS + BullMQ) | `api.ai.aatilis.ir` |

## ویژگی‌های کلیدی

- **Etebar:** مدیریت کامل اعتبارات سازمانی با 20+ ماژول (پرسنل، تأمین‌کنندگان، قراردادها، درخواست‌های خرید، معرفی‌نامه‌ها، اقساط، هزینه‌ها، گزارش‌ها)
- **Monorepo Architecture:** اشتراک‌گذاری کد بین اپلیکیشن‌ها از طریق `@atlas/*` packages (auth, database, ui, s3, persian-date, print)
- **Metronic UI:** استفاده از قالب Metronic 9.3.4 با Tailwind CSS v4 و پشتیبانی کامل RTL
- **Type-Safe:** TypeScript strict mode در تمام پروژه + Prisma ORM برای type-safe database access
- **Docker-Ready:** محیط dev و production کاملاً جداسازی شده با Docker Compose

---

## ساختار پروژه

```
atlas-platform/
├── apps/
│   ├── etebar/          # Next.js — سامانه اعتبارات
│   ├── payroll/         # Next.js — فیش حقوقی
│   └── ai-print/        # Next.js — چاپ هوشمند
├── services/
│   └── ai-print-api/    # NestJS — AI Print REST API + BullMQ workers
├── packages/
│   ├── core/            # پکیج‌های مشترک بین همه اپلیکیشن‌ها
│   │   ├── auth/        # NextAuth shared config
│   │   ├── config/      # متغیرهای محیطی مشترک
│   │   ├── database/    # Prisma schemas & migrations (etebar/payroll/ai-print)
│   │   ├── nestjs/      # NestJS shared modules
│   │   ├── s3/          # MinIO/S3 client
│   │   ├── types/       # TypeScript types مشترک
│   │   ├── ui/          # کامپوننت‌های UI مشترک (shadcn/ui)
│   │   ├── persian-date/# تبدیل تاریخ میلادی به جلالی
│   │   ├── print/       # ماژول چاپ مشترک
│   │   └── wp/          # WordPress integration helpers
│   └── ai-print/
│       ├── core/            # منطق مرکزی AI Print
│       ├── ai-providers/    # OpenAI / Gemini / GapGPT adapters
│       ├── image-pipeline/  # پردازش تصویر
│       └── prompt-engine/   # مدیریت prompt
├── docker/
│   ├── core/            # Dockerfile برای atlas-core:dev (shared node_modules)
│   ├── dev/             # Dockerfile و entrypoint برای محیط dev
│   └── prod/            # Dockerfile، Dockerfile.api و entrypoint های production
├── plugins/
│   └── ai-print-wp/     # پلاگین WordPress برای تست ai-print-api (فقط dev)
├── docs/                # مستندات پروژه
│   ├── core/            # راهنماهای کلی (AGENT_TEMPLATE.md, TEMPLATE.md)
│   └── etebar/          # مستندات اپلیکیشن etebar
├── vendor/metronic/     # قالب Metronic 9.3.4 (vendored)
├── docker-compose.dev.yml   # محیط development (name: atlas-dev)
├── docker-compose.prod.yml  # محیط production  (name: atlas-prod)
└── .prisma-engines/         # باینری‌های Prisma (offline build)
```

---

## پیش‌نیازها

- **Node.js** >= 22
- **pnpm** >= 9
- **Docker** & **Docker Compose** >= v2.20
- **Nexus npm mirror** روی `http://localhost:8081/repository/npm/` (برای build سریع‌تر، اختیاری)

---

## راه‌اندازی محیط Development

### ۱. نصب وابستگی‌ها

```bash
pnpm install
```

> `shamefully-hoist=true` در `.npmrc` تنظیم شده — همه packages در root نصب می‌شوند.

### ۲. کپی فایل‌های محیطی

```bash
# برای هر اپلیکیشن
cp apps/etebar/.env.example apps/etebar/.env.local
cp apps/payroll/.env.example apps/payroll/.env.local
cp apps/ai-print/.env.example apps/ai-print/.env.local
cp services/ai-print-api/.env.example services/ai-print-api/.env.local

# فایل اصلی محیط development
cp .env.development.example .env.development
```

### ۳. ساخت core image (یک بار)

```bash
pnpm docker:core:build
# معادل: docker build --network=host -t atlas-core:dev -f docker/core/Dockerfile .
```

### ۴. اجرای stack

```bash
pnpm docker:up
# یا
docker compose up -d
```

| سرویس | پورت |
|---|---|
| etebar | http://localhost:3002 |
| payroll | http://localhost:3003 |
| ai-print | http://localhost:3004 |
| ai-print-api | http://localhost:4010 |
| MinIO Console | http://localhost:9011 |
| WordPress (dev only) | http://localhost:8090 |

### ۵. اجرای مستقل (بدون Docker)

```bash
pnpm dev:etebar       # etebar روی پورت 3002
pnpm dev:payroll      # payroll روی پورت 3003
pnpm dev:ai-print     # ai-print روی پورت 3004
pnpm dev:ai-print-api # ai-print-api روی پورت 4010
```

### ۶. دسترسی به اپلیکیشن Etebar

پس از اجرای موفق، به `http://localhost:3002` بروید.

**کاربر پیش‌فرض:**
- ایمیل: `admin@example.com`
- رمز عبور: `123456`

> برای ایجاد کاربران اولیه: `pnpm --filter @atlas/etebar db:seed`

---

## دیتابیس (Prisma)

سه schema مجزا در `packages/core/database/prisma/`:

- `etebar/schema.prisma` — 30+ model برای مدیریت اعتبارات
- `payroll/schema.prisma` — مدل‌های فیش حقوقی
- `ai-print/schema.prisma` — مدل‌های چاپ هوشمند

```bash
# generate کردن همه client ها
pnpm --filter @atlas/database db:generate:all

# migrate در محیط dev
pnpm --filter @atlas/database db:migrate:etebar  -- <migration-name>
pnpm --filter @atlas/database db:migrate:payroll -- <migration-name>

# deploy در production (در entrypoint به صورت خودکار اجرا می‌شود)
pnpm --filter @atlas/database db:migrate:deploy:etebar
pnpm --filter @atlas/database db:migrate:deploy:payroll

# seed کردن داده‌های اولیه (فقط etebar)
pnpm --filter @atlas/etebar db:seed
```

دیتابیس‌ها:

| اپ | نام DB |
|---|---|
| etebar | `etebar_db` |
| payroll | `payroll_db` |
| ai-print | `aip_db` |

---

## مستندات و راهنماها

| فایل | توضیح |
|------|-------|
| `docs/core/AGENT_TEMPLATE.md` | خلاصه قوانین Metronic برای توسعه‌دهندگان و AI agents (50 خط) |
| `docs/core/TEMPLATE.md` | راهنمای کامل پیاده‌سازی قالب Metronic (1765 خط) |
| `docs/etebar/README.md` | مستندات اپلیکیشن Etebar |
| `AGENTS.md` | دستورالعمل‌های کلی برای AI coding agents |

> **نکته:** قبل از شروع توسعه UI در etebar، حتماً `docs/core/AGENT_TEMPLATE.md` را مطالعه کنید.

---

## Build و Production

### Build ایمیج‌ها

```bash
# همه اپ‌های Next.js
docker compose -f docker-compose.prod.yml --env-file .env.production build etebar payroll ai-print

# سرویس NestJS API
docker compose -f docker-compose.prod.yml --env-file .env.production build ai-print-api
```

### اجرای production روی لپ‌تاپ (همزمان با dev)

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production up -d
```

| سرویس | پورت production (لپ‌تاپ) | پورت production (سرور) |
|---|---|---|
| etebar | 3012 | 3012 |
| payroll | 3013 | 3013 |
| ai-print | 3014 | 3014 |
| ai-print-api | 4010 | 4010 |

> پورت‌های لپ‌تاپ از 3012 شروع می‌شوند تا با dev (3002/3003/3004) تداخل نداشته باشند.

### Push به Registry

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production push
```

Registry: `registry.aatilis.ir/atlas/<service>:latest`

---

## استقرار روی سرور

```bash
ssh -p 2488 aatilis.ir
cd ~/projects/atlas-platform
git pull
docker compose -f docker-compose.prod.yml --env-file .env.production pull etebar payroll ai-print ai-print-api
docker compose -f docker-compose.prod.yml --env-file .env.production up -d
```

### نگاشت دامنه‌ها (aaPanel + LiteSpeed)

| دامنه | پورت داخلی |
|---|---|
| `etebar.tavonigas.ir` | `127.0.0.1:3012` |
| `pars-hoonam.ir` | `127.0.0.1:3013` |
| `ai.aatilis.ir` | `127.0.0.1:3014` |
| `api.ai.aatilis.ir` | `127.0.0.1:4010` |

---

## متغیرهای محیطی

| فایل | کاربرد |
|---|---|
| `.env.development` | محیط dev (docker compose) |
| `.env.production` | محیط production |

متغیرهای کلیدی:

```
POSTGRES_USER / POSTGRES_PASSWORD
ETEBAR_DATABASE_URL / PAYROLL_DATABASE_URL / AI_PRINT_DATABASE_URL
ETEBAR_NEXTAUTH_URL / PAYROLL_NEXTAUTH_URL / AIPRINT_NEXTAUTH_URL
NEXTAUTH_SECRET
REDIS_PASSWORD
MINIO_ROOT_USER / MINIO_ROOT_PASSWORD
OPENAI_API_KEY / GEMINI_API_KEY / GAPGPT_API_KEY
AIPRINT_API_TOKEN
```

---

## npm Mirror (Nexus)

برای build سریع‌تر، پکیج‌ها از Nexus proxy کش می‌شوند:

- **لپ‌تاپ (host):** `http://localhost:8081/repository/npm/` — تنظیم در `.npmrc`
- **Docker build:** `http://host.docker.internal:8081/repository/npm/` — تنظیم در `docker/.npmrc`

---

## نکات مهم Docker

- **Dev:** یک `atlas-core:dev` image مشترک، node_modules را از طریق named volume به همه app ها می‌رساند.
- **Production:** هر اپ یک image مستقل دارد. Prisma symlink ها در builder با `cp -rL` resolve می‌شوند تا در runner stage broken link نباشد.
- **Prisma engines:** باینری‌های آفلاین در `.prisma-engines/` قرار دارند — در build نیازی به اینترنت نیست.
- **WordPress/MariaDB:** فقط در `docker-compose.dev.yml` (dev) برای تست پلاگین `ai-print-wp` وجود دارند — در production حذف شده‌اند.
