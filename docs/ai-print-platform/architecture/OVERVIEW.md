# AI Print Platform — معماری سیستم

---

## اجزای اصلی

```
WordPress (chaapica.ir)
    ↓ REST API + Webhook
ai-print-api (NestJS) :4010
    ↓ BullMQ jobs
    ↓ AI Providers (OpenAI / GapGPT / Gemini / Stability)
    ↓ MinIO (ذخیره فایل‌ها)
    ↓ PostgreSQL (aip_db)
ai-print (Next.js) :3014
    ↓ Dashboard مدیریت سفارشات
```

## Data Flow — از سفارش تا تحویل

```
1. WP plugin → POST /api/v1/orders/upload (PNG file)
2. WP plugin → POST /api/v1/orders (با fileKey)
3. API → ایجاد Order در DB (status: PENDING)
4. BullMQ Worker → دریافت job
5. Worker → AI Provider → ساخت preview
6. Worker → MinIO → آپلود preview
7. Worker → Order status: PREVIEW_READY
8. مدیر → GET /api/v1/orders/:id/release
9. Worker → ساخت TIFF نهایی → MinIO
10. Worker → Order status: PRINT_READY
11. API → POST webhook → WP plugin
12. WP → ذخیره TIFF URL در order
```

## سرویس‌ها (Production)

| سرویس | Image | Port | Container |
|--------|-------|------|-----------|
| Dashboard | `registry.aatilis.ir/atlas/ai-print` | 127.0.0.1:3014 | atlas-ai-print-prod |
| API | `registry.aatilis.ir/atlas/ai-print-api` | 127.0.0.1:4010 | atlas-ai-print-api-prod |
| PostgreSQL | postgres | 5432 (internal) | atlas-postgres-prod |
| Redis | redis | 6379 (internal) | atlas-redis-prod |
| MinIO | minio | 9000 (internal) | atlas-minio-prod |

## Authentication

- **WP → API:** Bearer token در header (`X-API-Token`)
- **Dashboard → API:** session (NextAuth.js)
- **Webhook:** HMAC-SHA256 signature (`X-Signature: sha256=<hex>`)

## API Endpoints اصلی

```
GET  /api/v1/health/live          — health check
GET  /api/v1/health/ready         — readiness check
GET  /api/v1/auth/test            — تأیید token

POST /api/v1/orders/upload        — آپلود فایل PNG
POST /api/v1/orders               — ایجاد سفارش
GET  /api/v1/orders/:id           — جزئیات سفارش
POST /api/v1/orders/:id/release   — تأیید و ساخت TIFF

GET  /api/v1/dashboard/orders     — آمار سفارشات
GET  /api/v1/dashboard/analytics  — تحلیل‌ها
GET  /api/v1/dashboard/providers/health — وضعیت AI providerها
```

## Tenant Model

هر Tenant یک مشتری از پلتفرم است (مثلاً یک فروشگاه WooCommerce):

```prisma
model Tenant {
  id             String   @id
  name           String
  slug           String   @unique
  apiToken       String   @unique
  webhookUrl     String?
  webhookSecret  String?
}
```

آینده: هر tenant می‌تواند API key مختص خودش را برای هر AI provider داشته باشد.
(→ [`features/PROVIDER_SETTINGS.md`](../features/PROVIDER_SETTINGS.md))

## تصمیمات طراحی

| موضوع | تصمیم | دلیل |
|-------|--------|-------|
| Schema | `@prisma/ai-print-client` مشترک | یک‌جا بودن migration |
| Queue | BullMQ + Redis | پردازش async بدون timeout |
| Storage | MinIO | self-hosted، سازگار با S3 |
| pnpm | `--node-linker=hoisted` در Docker | pnpm 11 strict isolation مشکل داشت |
| Webhook signature | `sha256=<hex>` | سازگاری با WooCommerce pattern |
