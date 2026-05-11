# فاز 1: ساختار و Skeleton در Atlas Platform

## هدف فاز
ایجاد ساختار پوشه‌ها و فایل‌های پایه برای ai-print در atlas-platform با استفاده از زیرساخت مشترک.

## پیش‌نیاز
✅ پروژه atlas-platform با etebar و payroll کار می‌کند
✅ پروژه مبدأ: `/home/saeed/projects/ai-print-platform`

---

## تسک 1.1: آپدیت pnpm-workspace.yaml

```yaml
packages:
  - 'apps/*'
  - 'packages/core/*'
  - 'services/*'
  - 'packages/ai-print/*'
```

**کامیت:** `chore(ai-print): update pnpm workspace for ai-print packages`

---

## تسک 1.2: ایجاد ساختار پوشه‌ها

```bash
# NestJS API service
mkdir -p services/ai-print-api/prisma/migrations
mkdir -p services/ai-print-api/src/{auth,orders,jobs,storage,ai,pricing,health,dashboard,wp,prisma,common}

# Shared packages
mkdir -p packages/ai-print/core/src/{types,constants}
mkdir -p packages/ai-print/ai-providers/src/{providers,interfaces}
mkdir -p packages/ai-print/image-pipeline/src
mkdir -p packages/ai-print/prompt-engine/src/templates

# Core shared packages (جدید)
mkdir -p packages/core/nestjs/src
mkdir -p packages/core/s3/src
mkdir -p packages/core/wp/src

# Dashboard app
mkdir -p apps/ai-print/app/{api,dashboard,login}
mkdir -p apps/ai-print/components/layouts
mkdir -p apps/ai-print/lib
mkdir -p apps/ai-print/public

# WordPress plugin
mkdir -p plugins/ai-print-wp/includes/{Admin,Api,Frontend,Webhook,WooCommerce}
mkdir -p plugins/ai-print-wp/templates
```

**کامیت:** `chore(ai-print): create folder structure`

---

## تسک 1.3: ایجاد package.json برای services/ai-print-api

از `/home/saeed/projects/ai-print-platform/apps/api/package.json` کپی کن و name را به `@atlas/ai-print-api` تغییر بده.

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/package.json services/ai-print-api/
cp /home/saeed/projects/ai-print-platform/apps/api/tsconfig.json services/ai-print-api/
cp /home/saeed/projects/ai-print-platform/apps/api/nest-cli.json services/ai-print-api/
```

**کامیت:** `feat(ai-print-api): add package.json and ts configs`

---

## تسک 1.4: کپی packages از MVP

```bash
# core
cp -r /home/saeed/projects/ai-print-platform/packages/core/* packages/ai-print/core/

# ai-providers
cp -r /home/saeed/projects/ai-print-platform/packages/ai-providers/* packages/ai-print/ai-providers/

# image-pipeline
cp -r /home/saeed/projects/ai-print-platform/packages/image-pipeline/* packages/ai-print/image-pipeline/

# prompt-engine
cp -r /home/saeed/projects/ai-print-platform/packages/prompt-engine/* packages/ai-print/prompt-engine/
```

**کامیت:** `feat(ai-print): copy shared packages from MVP`

---

## تسک 1.5: ایجاد Dashboard skeleton

### package.json
```json
{
  "name": "@atlas/ai-print",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  }
}
```

### tsconfig.json, next.config.ts, app/layout.tsx, app/globals.css
از الگوی OVERVIEW.md استفاده کن.

**کامیت:** `feat(ai-print-dashboard): create Next.js skeleton with Metronic`

---

## تسک 1.6: کپی WordPress plugin

```bash
cp -r /home/saeed/projects/ai-print-platform/apps/wp-plugin/* plugins/ai-print-wp/
```

**کامیت:** `feat(ai-print-wp): copy WordPress plugin from MVP`

---

## تسک 1.7: آپدیت docker-compose.yml

سرویس‌های زیر را به `docker-compose.yml` اضافه کن:

> ⚠️ **قانون مهم Docker ports**: سرویس‌های زیرساختی (DB, Redis, MinIO API) نباید port روی host باز کنند. فقط از طریق شبکه داخلی Docker (`atlas-network`) قابل دسترسی‌اند. فقط سرویس‌هایی که کاربر مستقیم باهاشون کار می‌کند port روی host می‌گیرند: Dashboard ها، NestJS API، MinIO Console، WordPress.

```yaml
  # MinIO - سرویس مشترک هسته
  minio:
    image: minio/minio
    container_name: atlas-minio-dev
    restart: unless-stopped
    ports:
      - '9011:9001'   # فقط Console برای مدیریت در مرورگر
    # ⚠️ MinIO API (9000) port روی host ندارد — فقط از داخل containers قابل دسترسی
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    command: server /data --console-address ":9001"
    volumes:
      - minio_data:/data
    networks:
      - atlas-network

  # WordPress - سرویس مشترک هسته
  wordpress:
    image: wordpress:latest
    container_name: atlas-wordpress-dev
    restart: unless-stopped
    ports:
      - '8090:80'
    environment:
      WORDPRESS_DB_HOST: db:5432
      WORDPRESS_DB_USER: atlas
      WORDPRESS_DB_PASSWORD: atlas
      WORDPRESS_DB_NAME: wordpress
    volumes:
      - wordpress_data:/var/www/html
      - ./plugins/ai-print-wp:/var/www/html/wp-content/plugins/ai-print-wp
    depends_on:
      db:
        condition: service_healthy
    networks:
      - atlas-network

  # AI Print API
  ai-print-api:
    image: node:22-bookworm
    container_name: atlas-ai-print-api-dev
    restart: unless-stopped
    working_dir: /app
    environment:
      API_PORT: 4010
      API_HOST: 0.0.0.0
      DATABASE_URL: "postgresql://atlas:atlas@db:5432/aip_db"
      REDIS_HOST: redis
      REDIS_PORT: 6379
      MINIO_ENDPOINT: minio
      MINIO_PORT: 9000
      MINIO_USE_SSL: "false"
      MINIO_ACCESS_KEY: minioadmin
      MINIO_SECRET_KEY: minioadmin
      MINIO_BUCKET: aip-assets
    volumes:
      - ./services/ai-print-api:/app/services/ai-print-api:delegated
      - ./packages/ai-print:/app/packages/ai-print:delegated
      - ./node_modules:/app/node_modules:ro
    ports:
      - '4010:4010'
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
    command: ["bash", "-lc", "cd /app/services/ai-print-api && npx nest start --watch"]
    networks:
      - atlas-network

  # AI Print Dashboard
  ai-print:
    build:
      context: .
      dockerfile: docker/dev/Dockerfile
      args:
        APP_NAME: ai-print
    container_name: atlas-ai-print-dev
    restart: unless-stopped
    env_file:
      - .env.development
    environment:
      NODE_ENV: development
      DATABASE_URL: "postgresql://atlas:atlas@db:5432/atlas"
      NEXTAUTH_URL: "http://localhost:3004"
      REDIS_URL: "redis://redis:6379"
      NEXT_PUBLIC_API_BASE_URL: "http://localhost:4010"
    volumes:
      - ./apps:/app/apps:delegated
      - ./packages:/app/packages:delegated
      - ./vendor:/app/vendor:delegated
      - ./node_modules:/app/node_modules:ro
      - ai_print_next_cache:/app/apps/ai-print/.next
    ports:
      - '3004:3000'
    depends_on:
      core:
        condition: service_healthy
      db:
        condition: service_healthy
    networks:
      - atlas-network
```

و volumes:
```yaml
volumes:
  postgres_dev_data:
  redis_dev_data:
  etebar_next_cache:
  payroll_next_cache:
  ai_print_next_cache:
  minio_data:
  wordpress_data:
```

**کامیت:** `chore(ai-print): add docker services (minio, wordpress, api, dashboard)`

---

## تسک 1.8: ایجاد دیتابیس aip_db

```bash
docker compose up -d db
docker exec -it atlas-postgres-dev psql -U atlas -c "CREATE DATABASE aip_db;"
```

**کامیت:** `chore(ai-print): create aip_db database in atlas PostgreSQL`

---

## تسک 1.9: آپدیت package.json روت

```json
{
  "scripts": {
    "dev:ai-print": "pnpm --filter @atlas/ai-print dev",
    "dev:ai-print-api": "pnpm --filter @atlas/ai-print-api start:dev",
    "build:ai-print": "pnpm --filter @atlas/ai-print build",
    "build:ai-print-api": "pnpm --filter @atlas/ai-print-api build"
  }
}
```

**کامیت:** `chore(ai-print): add dev/build scripts to root package.json`

---

## تسک 1.10: pnpm install و verify

```bash
pnpm install
pnpm --filter @aipp/core build 2>&1 || echo "no build - OK"
```

**کامیت:** `chore(ai-print): install dependencies and verify`

---

## خلاصه فاز 1
- ساختار پوشه‌ها ایجاد شد
- Docker services مشترک (MinIO, WordPress) اضافه شدند
- دیتابیس `aip_db` در PostgreSQL مشترک ایجاد شد
- Redis مشترک استفاده می‌شود
