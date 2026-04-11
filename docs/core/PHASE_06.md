# فاز ۶: تبدیل معماری Docker به Multi-Container Platform

## هدف
تبدیل معماری Docker از دو image سنگین مستقل به یک معماری سبک multi-container که:
- یک image پایه مشترک (`atlas-core:dev`) دارد
- هر app یک container سبک مستقل است
- `node_modules` از host به صورت read-only mount می‌شود
- اضافه کردن app جدید فقط یک entry در `docker-compose.dev.yml` نیاز دارد

---

## معماری قبل از تغییر

```
etebar-app:latest   (2.55GB) ← image سنگین با node_modules داخل
payroll-app:latest  (2.55GB) ← image سنگین با node_modules داخل
```

هر image شامل node_modules کامل بود — هر بار rebuild = دانلود مجدد همه پکیج‌ها.

---

## معماری جدید

```
node:22-bookworm (base لوکال)
        ↓
atlas-core:dev  ← node + pnpm — یک بار build
        ↓
atlas-platform-etebar:latest  ← فقط entrypoint (~600MB، بدون node_modules اضافه)
atlas-platform-payroll:latest ← فقط entrypoint (~600MB، بدون node_modules اضافه)
```

**Containers در حال اجرا:**

| Container | Image | Port | نقش |
|---|---|---|---|
| `atlas-core-dev` | `atlas-core:dev` | — | base: healthcheck + node_modules mount |
| `atlas-etebar-dev` | `atlas-platform-etebar` | 3002 | Next.js dev server |
| `atlas-payroll-dev` | `atlas-platform-payroll` | 3003 | Next.js dev server |
| `atlas-postgres-dev` | `postgres:18-alpine` | 5432 | Database |
| `atlas-redis-dev` | `redis:7-alpine` | 6379 | Cache |

---

## فایل‌های ایجاد/تغییر یافته

### `docker/core/Dockerfile`
Image پایه مشترک — فقط node + pnpm:

```dockerfile
FROM node:22-bookworm
RUN npm install -g pnpm --registry http://localhost:4873/ --silent
WORKDIR /app
```

> **نکته**: `node:22-bookworm` به صورت لوکال از image قدیمی پروژه extract شده.
> این image Debian bookworm + node 22 + OpenSSL 3 دارد — سازگار با host (glibc).

### `docker/dev/Dockerfile`
Image سبک برای هر app — از core ارث می‌برد:

```dockerfile
FROM atlas-core:dev
ARG APP_NAME=etebar
ENV APP_NAME=${APP_NAME}
COPY docker/dev/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENTRYPOINT ["/entrypoint.sh"]
```

### `docker/dev/entrypoint.sh`
- پاک کردن `.next/dev` cache
- اجرای `prisma migrate deploy` (فقط etebar)
- بررسی seed و اجرا در صورت نیاز (فقط etebar)
- راه‌اندازی `next dev`

### `docker/.npmrc`
فایل npmrc مخصوص docker — registry را به `host.docker.internal` تغییر می‌دهد:

```
registry=http://host.docker.internal:4873/
shamefully-hoist=true
...
```

### `docker-compose.dev.yml`
- سرویس `core` بدون `build` — از image موجود استفاده می‌کند
- `core` healthcheck: وجود `/app/node_modules/.bin/next`
- `etebar` و `payroll` منتظر `core: service_healthy` می‌مانند
- `node_modules` از host با `:ro` mount می‌شود

```yaml
volumes:
  - ./apps:/app/apps:delegated
  - ./packages:/app/packages:delegated
  - ./vendor:/app/vendor:delegated
  - ./node_modules:/app/node_modules:ro
```

---

## نحوه Build

### یک‌بار (یا وقتی node version تغییر کرد):
```bash
pnpm docker:core:build
# معادل:
# docker build --network=host -t atlas-core:dev -f docker/core/Dockerfile .
```

> `--network=host` ضروری است چون verdaccio روی `localhost:4873` است و
> داخل docker build context با `host.docker.internal` در دسترس نیست.

### Build app images:
```bash
pnpm docker:dev:build
# معادل: docker compose build
```

### راه‌اندازی:
```bash
pnpm docker:up        # docker compose up -d
pnpm docker:down      # docker compose down
pnpm docker:logs      # docker compose logs -f
```

---

## Registry محلی (Verdaccio)

تمام پکیج‌های npm از verdaccio محلی روی `localhost:4873` دریافت می‌شوند.

- **host**: `.npmrc` → `registry=http://localhost:4873/`
- **docker build**: `--network=host` + `--registry http://localhost:4873/`
- **container runtime**: `docker/.npmrc` → `registry=http://host.docker.internal:4873/`

در صورت قطع شدن verdaccio:
```bash
docker restart verdaccio
```

---

## اضافه کردن App جدید

برای اضافه کردن مثلاً `atlas-hr`:

1. فولدر `apps/hr` با `package.json` بساز
2. در `docker-compose.dev.yml` یک سرویس جدید اضافه کن:

```yaml
hr:
  build:
    context: .
    dockerfile: docker/dev/Dockerfile
    args:
      APP_NAME: hr
  container_name: atlas-hr-dev
  volumes:
    - ./apps:/app/apps:delegated
    - ./packages:/app/packages:delegated
    - ./vendor:/app/vendor:delegated
    - ./node_modules:/app/node_modules:ro
  ports:
    - '3004:3000'
  depends_on:
    core:
      condition: service_healthy
    db:
      condition: service_healthy
    redis:
      condition: service_healthy
```

3. `pnpm install` روی host
4. `docker compose up -d hr`

---

## نکات مهم

### سازگاری glibc/musl
`node_modules` روی host با **Ubuntu glibc** کامپایل شده — container باید از
**Debian bookworm** (نه alpine/musl) استفاده کند تا native binaries مثل
`@next/swc` و `prisma-engines` کار کنند.

### node_modules داخل apps و packages/core
فولدرهای `node_modules` داخل workspace packages (مثل `apps/etebar/node_modules`)
همه **symlink** به `../../node_modules/.pnpm/...` هستند و حجم واقعی ندارند.
این رفتار طبیعی pnpm workspace است و نباید حذف شوند.

### prisma generate
Prisma client باید با همان OS ای که اجرا می‌شود generate شده باشد.
اگر migration جدید اضافه شد:
```bash
# داخل container etebar:
docker exec -it atlas-etebar-dev sh
pnpm --filter @atlas/database db:generate
```
