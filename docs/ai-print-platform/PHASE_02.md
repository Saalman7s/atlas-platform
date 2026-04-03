# فاز 2: انتقال Backend — NestJS API به services/ai-print-api

---

## گزارش فاز ۱ — وضعیت واقعی پیاده‌سازی‌شده

### ✅ تسک‌های انجام‌شده

#### ساختار پوشه‌ها (تسک 1.1 و 1.2)
- `pnpm-workspace.yaml` آپدیت شد: `apps/*`, `packages/core/*`, `services/*`, `packages/ai-print/*`
- همه پوشه‌های لازم ایجاد شدند

#### Refactor ساختار کلی (بعد از فاز ۱ — انجام شده)
ساختار اصلی پروژه برای تمیزتر شدن refactor شد:

```
atlas-platform/
├── apps/               ← قبلاً core/apps/
│   ├── etebar/
│   ├── payroll/
│   └── ai-print/
├── packages/
│   ├── core/           ← قبلاً core/packages/
│   │   ├── auth/       (@atlas/auth)
│   │   ├── config/     (@atlas/config)
│   │   ├── database/   (@atlas/database)
│   │   ├── nestjs/     (@atlas/nestjs — خالی، فاز بعد)
│   │   ├── s3/         (@atlas/s3 — خالی، فاز بعد)
│   │   ├── types/      (@atlas/types)
│   │   ├── ui/         (@atlas/ui)
│   │   └── wp/         (@atlas/wp — خالی، فاز بعد)
│   └── ai-print/
│       ├── core/       (@aipp/core)
│       ├── ai-providers/ (@aipp/ai-providers)
│       ├── image-pipeline/ (@aipp/image-pipeline)
│       └── prompt-engine/ (@aipp/prompt-engine)
├── vendor/
│   └── metronic/       ← قبلاً core/metronic/ — tracked (نه gitignored)
├── services/
│   └── ai-print-api/   (NestJS — port 4010)
├── plugins/
│   └── ai-print-wp/    (WordPress plugin)
└── docker/
```

#### فایل‌های اصلاح‌شده بعد از refactor:
- `apps/*/tsconfig.json` — paths: `../../packages/core/*` (۳ فایل)
- `apps/*/app/globals.css` — `../../vendor/metronic/` (۳ فایل)
- `docker/dev/entrypoint.sh` — `/app/apps/$APP_NAME`, `/app/packages/core/`
- `docker/prod/Dockerfile` — `/app/apps/${APP_NAME}`, `/app/packages/core/`
- `docker-compose.yml` — volumes: `./apps`, `./packages`, `./vendor`
- `.gitignore` — patterns به ساختار جدید منتقل شدند
- `pnpm-workspace.yaml` — `apps/*` و `packages/core/*`

#### packages از MVP کپی شدند (تسک 1.4)
- `@aipp/core`, `@aipp/ai-providers`, `@aipp/image-pipeline`, `@aipp/prompt-engine`

#### Dashboard skeleton ساخته شد (تسک 1.5)
- `apps/ai-print/` با Next.js + Metronic + Vazirmatn
- `package.json` بدون dependencies (همه از root node_modules)
- `tsconfig.json`, `next.config.ts`, `app/layout.tsx`, `app/providers.tsx`
- `app/globals.css` با import از `vendor/metronic`
- `lib/auth.ts`, `lib/db.ts`, `app/api/auth/[...nextauth]/route.ts`

#### WordPress plugin کپی شد (تسک 1.6)

#### Docker Compose آپدیت شد (تسک 1.7)
سرویس‌های جدید: `ai-print` (port 3004), `ai-print-api` (port 4010), `minio` (port 9011), `wordpress` (port 8090)

#### دیتابیس `aip_db` ساخته شد (تسک 1.8)
روی همان PostgreSQL مشترک (atlas-postgres-dev)

#### services/ai-print-api skeleton (تسک 1.3)
- `package.json` با name `@atlas/ai-print-api`
- `tsconfig.json`, `nest-cli.json` از MVP کپی شدند

### ⚠️ نکات مهم برای فاز ۲

**Prisma versions در services/ai-print-api:**
نسخه پایدار نهایی در atlas-platform:
- `@prisma/client`: `6.10.1`
- `prisma`: `6.10.1`
- `@prisma/adapter-pg`: استفاده نمی‌شود (datasource URL مستقیم در `PrismaService`)

**مسیرهای صحیح در container:**
- Apps: `/app/apps/$APP_NAME`
- Core packages: `/app/packages/core/`
- AI-print packages: `/app/packages/ai-print/`
- Vendor (metronic): `/app/vendor/metronic/`

**metronic tracked است:**
`vendor/metronic/` در git tracked است (نه gitignored) تا بروزرسانی‌های Keenthemes قابل ردیابی باشند.

---

## هدف فاز ۲
انتقال کامل ماژول‌های NestJS از MVP (`/home/saeed/projects/ai-print-platform/apps/api/`) به `services/ai-print-api/` در atlas-platform با رعایت قوانین کدنویسی هسته.

## پیش‌نیاز
✅ فاز 1 کامل شده — ساختار پوشه‌ها و skeleton ها آماده‌اند
✅ `pnpm install` با موفقیت اجرا شده
✅ `packages/ai-print/*` کپی و آماده‌اند
✅ ساختار refactor شده: `apps/`, `packages/core/`, `vendor/metronic/`

## گزارش واقعی نهایی فاز ۲ (Done)
- API با تمام ماژول‌ها روی `4010` بالا می‌آید
- `ValidationPipe` سراسری فعال است
- DTOهای orders/wp با `class-validator` اعتبارسنجی می‌شوند
- `health/live` و `health/ready` هر دو 200 هستند
- endpointهای token‌دار (`dashboard/analytics`, `pricing/calculate`) با `Bearer dev-token-default` پاس می‌شوند
- startup کانتینر شامل `prisma db push` + `prisma generate` + upsert tenant پیش‌فرض است

## ⚠️ قوانین کدنویسی NestJS (رعایت اجباری)
- **هیچ `any` استفاده نشود** — همیشه type صریح بنویس
- **هیچ `console.log` استفاده نشود** — فقط از `Logger` خود NestJS استفاده کن
- **نام فایل‌ها kebab-case باشد** (مثلاً `job-worker.service.ts`)
- **DTOها با `class-validator` اعتبارسنجی شوند** — هر فیلد decorator مناسب داشته باشد
- **Controllerها با prefix `api/v1/` باشند** (مثلاً `@Controller('api/v1/orders')`)
- **هر ماژول در پوشه جداگانه** با فایل‌های `*.module.ts`, `*.service.ts`, `*.controller.ts`
- **حجم هر patch حداکثر 1200 توکن** — اگر فایلی بزرگ است به چند patch تقسیم کن

---

## تسک 2.1: انتقال Prisma Schema و تنظیمات

### فایل: `services/ai-print-api/prisma/schema.prisma`

از مبدأ کپی کن:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/prisma/schema.prisma services/ai-print-api/prisma/
```

> ⚠️ این schema مستقل از `packages/core/database` است — DB جداگانه (aip_db)

### فایل: `services/ai-print-api/.env`

> ⚠️ **NestJS API داخل Docker اجرا می‌شود** — hostname های داخلی Docker استفاده کن.

```env
DATABASE_URL="postgresql://atlas:atlas@db:5432/aip_db"
REDIS_HOST=redis
REDIS_PORT=6379
MINIO_ENDPOINT=minio
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET=aip-assets
API_PORT=4010
API_HOST=0.0.0.0
CORS_ORIGINS=http://localhost:3004,http://localhost:3000
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=120
JOB_WORKER_CONCURRENCY=3
UPLOAD_MAX_FILE_BYTES=26214400
DEFAULT_TENANT_SLUG=default
DEFAULT_TENANT_NAME=Default Tenant
DEFAULT_TENANT_API_TOKEN=dev-token-default
DEFAULT_TENANT_WEBHOOK_SECRET=dev-webhook-secret
```

### اجرای migration:
```bash
cd services/ai-print-api
npx prisma generate
npx prisma db push
```

### چک‌لیست:
- [x] `schema.prisma` کپی شده با 6 مدل: Tenant, Order, Job, InputFile, File, PricingRule
- [x] 4 enum: OrderStatus(8), JobStatus(4), Priority(2), FileType(4)
- [x] `.env` با تمام متغیرهای لازم
- [x] `prisma generate` بدون خطا
- [x] `prisma db push` بدون خطا

**کامیت:** `feat(ai-print-api): add Prisma schema and env configuration`

---

## تسک 2.2: ماژول Prisma Service

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/prisma/prisma.module.ts services/ai-print-api/src/prisma/
cp /home/saeed/projects/ai-print-platform/apps/api/src/prisma/prisma.service.ts services/ai-print-api/src/prisma/
```

> ✅ در نسخه نهایی، `PrismaService` با `datasources.db.url` پیاده‌سازی شده و از `@prisma/adapter-pg` استفاده نمی‌کند.
> `PrismaModule` همچنان `@Global()` است و export می‌شود.

### چک‌لیست:
- [x] `PrismaModule` با `@Global()` decorator
- [x] `PrismaService` با `$connect` و `$disconnect`
- [x] بدون `console.log` — فقط `Logger`

**کامیت:** `feat(ai-print-api): add Prisma module and service`

---

## تسک 2.3: ماژول Common (Logger + Rate Limit)

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/common/structured-logger.service.ts services/ai-print-api/src/common/
cp /home/saeed/projects/ai-print-platform/apps/api/src/common/rate-limit.middleware.ts services/ai-print-api/src/common/
```

### بازبینی:
- `StructuredLoggerService` باید `LoggerService` از `@nestjs/common` را implement کند
- `createRateLimitMiddleware` باید type-safe باشد (بدون `any`)

### چک‌لیست:
- [x] بدون `any` در هر دو فایل
- [x] بدون `console.log`

**کامیت:** `feat(ai-print-api): add common utilities (logger, rate-limit)`

---

## تسک 2.4: ماژول Auth (Tenant Authentication)

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/auth/auth.module.ts services/ai-print-api/src/auth/
cp /home/saeed/projects/ai-print-platform/apps/api/src/auth/tenant-auth.guard.ts services/ai-print-api/src/auth/
cp /home/saeed/projects/ai-print-platform/apps/api/src/auth/auth.controller.ts services/ai-print-api/src/auth/
cp /home/saeed/projects/ai-print-platform/apps/api/src/auth/current-tenant.decorator.ts services/ai-print-api/src/auth/
```

### ⚠️ نکته مهم:
- Auth در ai-print API **Bearer Token** بر اساس Tenant است (نه NextAuth)
- `TenantAuthGuard` از `Authorization` header، `apiToken` Tenant را بررسی می‌کند
- مطمئن شو Guard از `PrismaService` برای lookup استفاده می‌کند

### چک‌لیست:
- [x] `TenantAuthGuard` implements `CanActivate`
- [x] `@CurrentTenant()` decorator کار می‌کند
- [x] بدون `any` و `console.log`

**کامیت:** `feat(ai-print-api): add tenant auth module with guard and decorator`

---

## تسک 2.5: ماژول Storage (MinIO)

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/storage/storage.module.ts services/ai-print-api/src/storage/
cp /home/saeed/projects/ai-print-platform/apps/api/src/storage/storage.service.ts services/ai-print-api/src/storage/
```

### چک‌لیست:
- [x] `StorageService` با upload, download, presigned URL, health check
- [x] از env vars: `MINIO_ENDPOINT`, `MINIO_PORT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MINIO_BUCKET`
- [x] بدون `any`

**کامیت:** `feat(ai-print-api): add storage module with MinIO service`

---

## تسک 2.6: ماژول Orders

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/orders/orders.module.ts services/ai-print-api/src/orders/
cp /home/saeed/projects/ai-print-platform/apps/api/src/orders/orders.service.ts services/ai-print-api/src/orders/
cp /home/saeed/projects/ai-print-platform/apps/api/src/orders/orders.controller.ts services/ai-print-api/src/orders/
mkdir -p services/ai-print-api/src/orders/dto
cp /home/saeed/projects/ai-print-platform/apps/api/src/orders/dto/*.ts services/ai-print-api/src/orders/dto/
```

### چک‌لیست:
- [x] DTOها با `class-validator`
- [x] Controller با prefix `api/v1/`
- [x] بدون `any` و `console.log`

**کامیت:** `feat(ai-print-api): add orders module with validated DTOs`

---

## تسک 2.7: ماژول Pricing

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/pricing/pricing.module.ts services/ai-print-api/src/pricing/
cp /home/saeed/projects/ai-print-platform/apps/api/src/pricing/pricing.service.ts services/ai-print-api/src/pricing/
cp /home/saeed/projects/ai-print-platform/apps/api/src/pricing/pricing.controller.ts services/ai-print-api/src/pricing/
```

**کامیت:** `feat(ai-print-api): add pricing module`

---

## تسک 2.8: ماژول AI (Providers + Fallback)

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/ai/ai.module.ts services/ai-print-api/src/ai/
cp /home/saeed/projects/ai-print-platform/apps/api/src/ai/ai.service.ts services/ai-print-api/src/ai/
```

**کامیت:** `feat(ai-print-api): add AI module with fallback service`

---

## تسک 2.9: ماژول Jobs (BullMQ Worker)

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/jobs/jobs.module.ts services/ai-print-api/src/jobs/
cp /home/saeed/projects/ai-print-platform/apps/api/src/jobs/job-worker.service.ts services/ai-print-api/src/jobs/
```

> Queue names با prefix `aipp:` از queue های دیگر جدا هستند (Redis مشترک).

**کامیت:** `feat(ai-print-api): add jobs module with BullMQ worker`

---

## تسک 2.10: ماژول Health

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/health/health.module.ts services/ai-print-api/src/health/
cp /home/saeed/projects/ai-print-platform/apps/api/src/health/health.controller.ts services/ai-print-api/src/health/
```

### چک‌لیست:
- [x] `/api/v1/health/live` — 200 OK همیشه
- [x] `/api/v1/health/ready` — چک DB, Redis, MinIO

**کامیت:** `feat(ai-print-api): add health module`

---

## تسک 2.11: ماژول Dashboard

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/dashboard/dashboard.module.ts services/ai-print-api/src/dashboard/
cp /home/saeed/projects/ai-print-platform/apps/api/src/dashboard/dashboard.service.ts services/ai-print-api/src/dashboard/
cp /home/saeed/projects/ai-print-platform/apps/api/src/dashboard/dashboard.controller.ts services/ai-print-api/src/dashboard/
```

### چک‌لیست:
- [x] 5 endpoint: `/orders`, `/jobs`, `/provider-health`, `/analytics`, `/metrics`
- [x] همه با `@UseGuards(TenantAuthGuard)` محافظت شده
- [x] return type ها صریح

**کامیت:** `feat(ai-print-api): add dashboard module with analytics`

---

## تسک 2.12: ماژول WP (WordPress Integration)

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/wp/wp.module.ts services/ai-print-api/src/wp/
cp /home/saeed/projects/ai-print-platform/apps/api/src/wp/wp-orders.controller.ts services/ai-print-api/src/wp/
cp /home/saeed/projects/ai-print-platform/apps/api/src/wp/wp-orders.service.ts services/ai-print-api/src/wp/
mkdir -p services/ai-print-api/src/wp/dto
cp /home/saeed/projects/ai-print-platform/apps/api/src/wp/dto/create-wp-order.dto.ts services/ai-print-api/src/wp/dto/
```

### DTO با class-validator:
```typescript
import { IsOptional, IsString, IsEnum, IsInt, IsArray, Min, Max } from 'class-validator';
import { Priority } from '@prisma/client';

export class CreateWpOrderDto {
  @IsOptional() @IsString() externalId?: string;
  @IsOptional() @IsEnum(Priority) priority?: Priority;
  @IsArray() @IsString({ each: true }) services!: string[];
  @IsOptional() @IsString() customPrompt?: string;
  @IsOptional() @IsInt() @Min(1) @Max(10) outputCount?: number;
  @IsOptional() @IsString() provider?: string;
  @IsOptional() @IsString() inputFileId?: string;
}
```

### چک‌لیست:
- [x] 4 endpoint: upload, submitOrder, getStatus, releaseHq
- [x] Webhook با HMAC signature
- [x] بدون `any` و `console.log`

**کامیت:** `feat(ai-print-api): add WP orders module with upload and webhook`

---

## تسک 2.13: فایل‌های Root — main.ts, app.module.ts

```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/main.ts services/ai-print-api/src/
cp /home/saeed/projects/ai-print-platform/apps/api/src/app.module.ts services/ai-print-api/src/
cp /home/saeed/projects/ai-print-platform/apps/api/src/app.service.ts services/ai-print-api/src/
cp /home/saeed/projects/ai-print-platform/apps/api/src/app.controller.ts services/ai-print-api/src/
cp /home/saeed/projects/ai-print-platform/apps/api/src/env.loader.ts services/ai-print-api/src/
```

### ⚠️ آپدیت main.ts — اضافه کردن ValidationPipe:
```typescript
import { ValidationPipe } from '@nestjs/common';
app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
```

### چک‌لیست:
- [x] `AppModule` تمام ماژول‌ها را import می‌کند
- [x] `main.ts` با ValidationPipe، helmet، CORS، rate-limit
- [x] Port 4010 و host 0.0.0.0
- [x] `env.loader.ts` مسیرهای .env را درست resolve می‌کند

**کامیت:** `feat(ai-print-api): add main entry point and app module`

---

## تسک 2.14: Build و تست اولیه

```bash
# install روی host (registry mirror)
pnpm install

# بالا آوردن API (startup شامل db push + generate + seed + build + run)
docker compose up -d ai-print-api

# لاگ برای بررسی
docker compose logs ai-print-api --tail=120
```

### تست endpoints:
```bash
curl http://localhost:4010/api/v1/health/live
curl -H "Authorization: Bearer dev-token-default" http://localhost:4010/api/v1/dashboard/analytics
curl -H "Authorization: Bearer dev-token-default" "http://localhost:4010/api/v1/pricing/calculate?services=portrait_retouch,background_remove"
```

### چک‌لیست نهایی:
- [x] `pnpm build` بدون خطا
- [x] `pnpm start:dev` سرور بالا می‌آید روی port 4010
- [x] `/api/v1/health/live` پاسخ 200 می‌دهد
- [x] `/api/v1/health/ready` وضعیت DB و Redis را نشان می‌دهد
- [x] `/api/v1/pricing/calculate` با token کار می‌کند
- [x] `/api/v1/dashboard/analytics` با token کار می‌کند

**کامیت:** `chore(ai-print-api): verify build and basic endpoint tests`

---

## خلاصه فاز ۲

### کامیت‌های این فاز:
1. `feat(ai-print-api): add Prisma schema and env configuration`
2. `feat(ai-print-api): add Prisma module and service`
3. `feat(ai-print-api): add common utilities (logger, rate-limit)`
4. `feat(ai-print-api): add tenant auth module with guard and decorator`
5. `feat(ai-print-api): add storage module with MinIO service`
6. `feat(ai-print-api): add orders module with validated DTOs`
7. `feat(ai-print-api): add pricing module`
8. `feat(ai-print-api): add AI module with fallback service`
9. `feat(ai-print-api): add jobs module with BullMQ worker`
10. `feat(ai-print-api): add health module`
11. `feat(ai-print-api): add dashboard module with analytics`
12. `feat(ai-print-api): add WP orders module with upload and webhook`
13. `feat(ai-print-api): add main entry point and app module`
14. `chore(ai-print-api): verify build and basic endpoint tests`
15. `fix(ai-print-api): stabilize prisma runtime, startup migrations, and DTO validation`
16. `chore(ai-print-api): align npm registry to mirror and finalize docker startup flow`

### نتیجه:
- NestJS API کامل در `services/ai-print-api/` اجرا می‌شود
- تمام ماژول‌ها: auth, orders, jobs, storage, ai, pricing, health, dashboard, wp
- Prisma با DB مستقل `aip_db` (روی همان PostgreSQL مشترک) و نسخه پایدار `6.10.1`
- DTOها با class-validator
- `ValidationPipe` سراسری فعال است
- startup کانتینر API شامل `prisma db push` و `prisma generate` است
- tenant پیش‌فرض (`slug=default`, `apiToken=dev-token-default`) به صورت upsert ایجاد می‌شود
- بدون `any` و بدون `console.log`
