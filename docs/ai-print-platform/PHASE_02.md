# فاز 2: انتقال Backend — NestJS API به services/ai-print-api

## هدف فاز
انتقال کامل ماژول‌های NestJS از MVP (`/home/saeed/projects/ai-print-platform/apps/api/`) به `services/ai-print-api/` در atlas-platform با رعایت قوانین کدنویسی هسته.

## پیش‌نیاز
✅ فاز 1 کامل شده — ساختار پوشه‌ها و skeleton ها آماده‌اند
✅ `pnpm install` با موفقیت اجرا شده
✅ `packages/ai-print/*` کپی و آماده‌اند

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

> ⚠️ این schema مستقل از `core/packages/database` است — DB جداگانه (port 5432 (DB: aip_db))

### فایل: `services/ai-print-api/.env` (Docker — حالت اصلی)

> ⚠️ **NestJS API داخل Docker اجرا می‌شود** — بنابراین از hostname های داخلی Docker استفاده کن (نه `localhost`).
> سرویس‌های زیرساختی (DB, Redis, MinIO) port روی host ندارند و فقط از داخل شبکه Docker قابل دسترسی‌اند.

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
- [ ] `schema.prisma` کپی شده با 6 مدل: Tenant, Order, Job, InputFile, File, PricingRule
- [ ] 4 enum: OrderStatus(8), JobStatus(4), Priority(2), FileType(4)
- [ ] `.env` با تمام متغیرهای لازم
- [ ] `prisma generate` بدون خطا
- [ ] `prisma db push` بدون خطا

**کامیت:** `feat(ai-print-api): add Prisma schema and env configuration`

---

## تسک 2.2: ماژول Prisma Service

### فایل: `services/ai-print-api/src/prisma/prisma.module.ts`
از مبدأ کپی کن:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/prisma/prisma.module.ts services/ai-print-api/src/prisma/
cp /home/saeed/projects/ai-print-platform/apps/api/src/prisma/prisma.service.ts services/ai-print-api/src/prisma/
```

> ⚠️ اگر `prisma.service.ts` از `@prisma/adapter-pg` استفاده می‌کند، مطمئن شو وابستگی‌ها در `package.json` هست.
> PrismaService باید `@Global()` باشد و `PrismaModule` آن را export کند.

### چک‌لیست:
- [ ] `PrismaModule` با `@Global()` decorator
- [ ] `PrismaService` با `$connect` و `$disconnect`
- [ ] بدون `console.log` — فقط `Logger`

**کامیت:** `feat(ai-print-api): add Prisma module and service`

---

## تسک 2.3: ماژول Common (Logger + Rate Limit)

### فایل‌ها:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/common/structured-logger.service.ts services/ai-print-api/src/common/
cp /home/saeed/projects/ai-print-platform/apps/api/src/common/rate-limit.middleware.ts services/ai-print-api/src/common/
```

### بازبینی:
- `StructuredLoggerService` باید `LoggerService` از `@nestjs/common` را implement کند
- `createRateLimitMiddleware` باید type-safe باشد (بدون `any`)

### چک‌لیست:
- [ ] بدون `any` در هر دو فایل
- [ ] بدون `console.log`

**کامیت:** `feat(ai-print-api): add common utilities (logger, rate-limit)`

---

## تسک 2.4: ماژول Auth (Tenant Authentication)

### فایل‌ها:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/auth/auth.module.ts services/ai-print-api/src/auth/
cp /home/saeed/projects/ai-print-platform/apps/api/src/auth/tenant-auth.guard.ts services/ai-print-api/src/auth/
cp /home/saeed/projects/ai-print-platform/apps/api/src/auth/auth.controller.ts services/ai-print-api/src/auth/
cp /home/saeed/projects/ai-print-platform/apps/api/src/auth/current-tenant.decorator.ts services/ai-print-api/src/auth/
```

### ⚠️ نکته مهم:
- Auth در ai-print API **Bearer Token** بر اساس Tenant است (نه NextAuth)
- `TenantAuthGuard` از `Authorization` header، `apiToken` Tenant را بررسی می‌کند
- `@CurrentTenant()` decorator اطلاعات tenant را از request استخراج می‌کند
- مطمئن شو Guard از `PrismaService` برای lookup استفاده می‌کند

### بازبینی Guard:
- `TenantAuthGuard` باید `CanActivate` را implement کند
- نوع `request` باید صریح باشد (نه `any`)
- در صورت token نامعتبر `UnauthorizedException` throw کند

### چک‌لیست:
- [ ] `TenantAuthGuard` با type صریح (بدون `any`)
- [ ] `@CurrentTenant()` decorator کار می‌کند
- [ ] `AuthModule` ماژول‌ها را export می‌کند
- [ ] `AuthController` (اگر endpoint دارد) با prefix `api/v1/auth`

**کامیت:** `feat(ai-print-api): add tenant auth module with guard and decorator`

---

## تسک 2.5: ماژول Storage (MinIO)

### فایل‌ها:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/storage/storage.module.ts services/ai-print-api/src/storage/
cp /home/saeed/projects/ai-print-platform/apps/api/src/storage/storage.controller.ts services/ai-print-api/src/storage/
cp /home/saeed/projects/ai-print-platform/apps/api/src/storage/minio.service.ts services/ai-print-api/src/storage/
```

### بازبینی `minio.service.ts`:
- `MinioService` باید `OnModuleInit` را implement کند
- در `onModuleInit` بررسی bucket و ایجاد آن
- متدهای اصلی: `uploadBuffer`, `getPresignedUrl`, `getObjectBuffer`, `health`
- همه return type ها صریح باشند

### آپدیت Controller prefix:
```typescript
@Controller('api/v1/storage')
```

### چک‌لیست:
- [ ] `MinioService` با متدهای: uploadBuffer, getPresignedUrl, getObjectBuffer, health
- [ ] `StorageController` با prefix `api/v1/storage`
- [ ] بدون `any` و `console.log`

**کامیت:** `feat(ai-print-api): add storage module with MinIO service`

---

## تسک 2.6: ماژول Orders

### فایل‌ها:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/orders/orders.module.ts services/ai-print-api/src/orders/
cp /home/saeed/projects/ai-print-platform/apps/api/src/orders/orders.controller.ts services/ai-print-api/src/orders/
cp /home/saeed/projects/ai-print-platform/apps/api/src/orders/orders.service.ts services/ai-print-api/src/orders/
mkdir -p services/ai-print-api/src/orders/dto
cp /home/saeed/projects/ai-print-platform/apps/api/src/orders/dto/create-order.dto.ts services/ai-print-api/src/orders/dto/
```

### ⚠️ آپدیت‌های لازم:

#### 1. Controller prefix:
```typescript
@Controller('api/v1/orders')
```

#### 2. DTO با class-validator:
```typescript
import { IsOptional, IsString, IsEnum, IsInt, IsArray, Min, Max } from 'class-validator';
import { Priority } from '@prisma/client';

export class CreateOrderDto {
  @IsOptional() @IsString() tenantSlug?: string;
  @IsOptional() @IsString() externalId?: string;
  @IsOptional() @IsEnum(Priority) priority?: Priority;
  @IsOptional() @IsArray() @IsString({ each: true }) services?: string[];
  @IsOptional() @IsString() customPrompt?: string;
  @IsOptional() @IsInt() @Min(1) @Max(10) outputCount?: number;
  @IsOptional() @IsString() inputFileId?: string;
}
```

#### 3. فعال‌سازی ValidationPipe در main.ts:
```typescript
app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
```

### چک‌لیست:
- [ ] `OrdersService` با متدهای: create, findById, updateStatus
- [ ] `OrdersController` با prefix `api/v1/orders`
- [ ] `CreateOrderDto` با class-validator decorators
- [ ] `ValidationPipe` فعال در `main.ts`

**کامیت:** `feat(ai-print-api): add orders module with validated DTOs`

---

## تسک 2.7: ماژول Pricing

### فایل‌ها:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/pricing/pricing.module.ts services/ai-print-api/src/pricing/
cp /home/saeed/projects/ai-print-platform/apps/api/src/pricing/pricing.service.ts services/ai-print-api/src/pricing/
cp /home/saeed/projects/ai-print-platform/apps/api/src/pricing/pricing.controller.ts services/ai-print-api/src/pricing/
```

### بازبینی:
- `PricingController` باید prefix `api/v1/pricing` داشته باشد ✅ (در MVP درست است)
- `PricingService.calculate()` باید type صریح `PriceCalculationInput` و `PriceCalculationOutput` داشته باشد
- `@UseGuards(TenantAuthGuard)` و `@CurrentTenant()` استفاده شوند ✅

### چک‌لیست:
- [ ] `PricingService` با type های صریح
- [ ] `PricingController` با `api/v1/pricing`
- [ ] Guard و decorator اعمال شده

**کامیت:** `feat(ai-print-api): add pricing module`

---

## تسک 2.8: ماژول AI (Fallback Service)

### فایل‌ها:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/ai/ai.module.ts services/ai-print-api/src/ai/
cp /home/saeed/projects/ai-print-platform/apps/api/src/ai/ai-fallback.service.ts services/ai-print-api/src/ai/
cp /home/saeed/projects/ai-print-platform/apps/api/src/ai/ai.controller.ts services/ai-print-api/src/ai/
```

### بازبینی:
- `AiFallbackService` از `@aipp/ai-providers` استفاده می‌کند
- مطمئن شو import path ها درست resolve می‌شوند:
  ```typescript
  import { FallbackService } from '@aipp/ai-providers';
  ```
- Controller prefix: `api/v1/ai`

### چک‌لیست:
- [ ] `AiFallbackService` با fallback logic
- [ ] Import از `@aipp/ai-providers` resolve می‌شود
- [ ] بدون `any`

**کامیت:** `feat(ai-print-api): add AI module with fallback service`

---

## تسک 2.9: ماژول Health

### فایل‌ها:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/health/health.module.ts services/ai-print-api/src/health/
cp /home/saeed/projects/ai-print-platform/apps/api/src/health/health.service.ts services/ai-print-api/src/health/
cp /home/saeed/projects/ai-print-platform/apps/api/src/health/health.controller.ts services/ai-print-api/src/health/
```

### بازبینی:
- `HealthController` prefix `api/v1/health` ✅ (در MVP درست است)
- اندپوینت‌ها: `/live`, `/ready`, `/providers`
- `HealthService` باید DB و Redis و MinIO را چک کند

### چک‌لیست:
- [ ] سه endpoint: live, ready, providers
- [ ] بررسی connectivity به DB, Redis, MinIO

**کامیت:** `feat(ai-print-api): add health module`

---

## تسک 2.10: ماژول Dashboard (API endpoints)

### فایل‌ها:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/dashboard/dashboard.module.ts services/ai-print-api/src/dashboard/
cp /home/saeed/projects/ai-print-platform/apps/api/src/dashboard/dashboard.service.ts services/ai-print-api/src/dashboard/
cp /home/saeed/projects/ai-print-platform/apps/api/src/dashboard/dashboard.controller.ts services/ai-print-api/src/dashboard/
```

### بازبینی:
- `DashboardController` prefix `api/v1/dashboard` ✅
- اندپوینت‌ها: `/orders`, `/jobs`, `/providers/health`, `/analytics`, `/metrics`
- همه با `@UseGuards(TenantAuthGuard)` محافظت شده
- `DashboardService` با 5 متد: getOrders, getJobs, getProviderHealth, getAnalytics, getOperationalMetrics

### چک‌لیست:
- [ ] 5 endpoint dashboard کار می‌کند
- [ ] همه با TenantAuthGuard محافظت شده
- [ ] return type ها صریح (بدون `any`)

**کامیت:** `feat(ai-print-api): add dashboard module with analytics`

---

## تسک 2.11: ماژول WP (WordPress Integration Endpoints)

### فایل‌ها:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/wp/wp.module.ts services/ai-print-api/src/wp/
cp /home/saeed/projects/ai-print-platform/apps/api/src/wp/wp-orders.controller.ts services/ai-print-api/src/wp/
cp /home/saeed/projects/ai-print-platform/apps/api/src/wp/wp-orders.service.ts services/ai-print-api/src/wp/
mkdir -p services/ai-print-api/src/wp/dto
cp /home/saeed/projects/ai-print-platform/apps/api/src/wp/dto/create-wp-order.dto.ts services/ai-print-api/src/wp/dto/
```

### ⚠️ آپدیت‌های لازم:

#### DTO با class-validator:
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

### بازبینی WpOrdersService:
- `submitOrder` — ایجاد order + محاسبه pricing + ساخت prompt + enqueue job
- `getOrderStatus` — دریافت وضعیت با فایل‌ها و presigned URL
- `releaseHq` — آزادسازی فایل HQ + ارسال webhook
- `uploadInputImage` — آپلود تصویر با deduplicate بر اساس SHA256
- بدون `any` — همه type ها صریح باشند

### چک‌لیست:
- [ ] `WpOrdersController` با prefix `api/v1/orders` ✅
- [ ] 4 endpoint: upload, submitOrder, getStatus, releaseHq
- [ ] `CreateWpOrderDto` با class-validator
- [ ] Webhook با HMAC signature
- [ ] بدون `any` و `console.log`

**کامیت:** `feat(ai-print-api): add WP orders module with upload and webhook`

---

## تسک 2.12: فایل‌های Root — main.ts, app.module.ts, env.loader.ts

### فایل‌ها:
```bash
cp /home/saeed/projects/ai-print-platform/apps/api/src/main.ts services/ai-print-api/src/
cp /home/saeed/projects/ai-print-platform/apps/api/src/app.module.ts services/ai-print-api/src/
cp /home/saeed/projects/ai-print-platform/apps/api/src/app.service.ts services/ai-print-api/src/
cp /home/saeed/projects/ai-print-platform/apps/api/src/app.controller.ts services/ai-print-api/src/
cp /home/saeed/projects/ai-print-platform/apps/api/src/env.loader.ts services/ai-print-api/src/
```

### ⚠️ آپدیت main.ts:
اضافه کردن `ValidationPipe`:
```typescript
import { ValidationPipe } from '@nestjs/common';
// ...
app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
```

### چک‌لیست:
- [ ] `AppModule` تمام ماژول‌ها را import می‌کند
- [ ] `main.ts` با ValidationPipe، helmet، CORS، rate-limit
- [ ] Port 4010 و host 0.0.0.0
- [ ] `env.loader.ts` مسیرهای .env را درست resolve می‌کند

**کامیت:** `feat(ai-print-api): add main entry point and app module`

---

## تسک 2.13: Build و تست اولیه

### اجرای build:
```bash
cd services/ai-print-api
pnpm build
```

### اجرای dev (نیاز به docker services):
```bash
# ابتدا services بالا بیایند:
docker compose up -d db redis minio

# سپس migration:
cd services/ai-print-api
npx prisma db push

# سپس dev:
pnpm start:dev
```

### تست endpoints (با curl):
```bash
# Health check
curl http://localhost:4010/api/v1/health/live

# با Bearer token:
curl -H "Authorization: Bearer dev-token-default" http://localhost:4010/api/v1/dashboard/analytics

# Pricing:
curl -H "Authorization: Bearer dev-token-default" "http://localhost:4010/api/v1/pricing/calculate?services=portrait_retouch,background_remove"
```

### چک‌لیست نهایی:
- [ ] `pnpm build` بدون خطا
- [ ] `pnpm start:dev` سرور بالا می‌آید
- [ ] `/api/v1/health/live` پاسخ 200 می‌دهد
- [ ] `/api/v1/health/ready` وضعیت DB و Redis را نشان می‌دهد
- [ ] `/api/v1/pricing/calculate` با token کار می‌کند
- [ ] `/api/v1/dashboard/analytics` با token کار می‌کند

**کامیت:** `chore(ai-print-api): verify build and basic endpoint tests`

---

## خلاصه فاز 2

### کامیت‌های این فاز:
1. `feat(ai-print-api): add Prisma schema and env configuration`
2. `feat(ai-print-api): add Prisma module and service`
3. `feat(ai-print-api): add common utilities (logger, rate-limit)`
4. `feat(ai-print-api): add tenant auth module with guard and decorator`
5. `feat(ai-print-api): add storage module with MinIO service`
6. `feat(ai-print-api): add orders module with validated DTOs`
7. `feat(ai-print-api): add pricing module`
8. `feat(ai-print-api): add AI module with fallback service`
9. `feat(ai-print-api): add health module`
10. `feat(ai-print-api): add dashboard module with analytics`
11. `feat(ai-print-api): add WP orders module with upload and webhook`
12. `feat(ai-print-api): add main entry point and app module`
13. `chore(ai-print-api): verify build and basic endpoint tests`

### نتیجه:
- NestJS API کامل در `services/ai-print-api/` اجرا می‌شود
- تمام ماژول‌ها: auth, orders, jobs, storage, ai, pricing, health, dashboard, wp
- Prisma با DB مستقل (port 5432 (DB: aip_db))
- DTOها با class-validator
- بدون `any` و بدون `console.log`
