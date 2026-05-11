# AI Print Platform — مستندات

> پلتفرم چاپ هوشمند با استفاده از AI

---

## 📚 فهرست مستندات

### 1. [ISSUES_SUMMARY.md](./ISSUES_SUMMARY.md) — خلاصه مشکلات
**برای چه کسی:** مدیر پروژه، تیم لید
**محتوا:**
- خلاصه مشکلات بحرانی
- اولویت‌بندی tasks
- Plan اجرایی ۴ هفته‌ای
- Quick start guide

**زمان مطالعه:** ۵ دقیقه

---

### 2. [TASKS.md](./TASKS.md) — لیست کامل تسک‌ها
**برای چه کسی:** توسعه‌دهندگان
**محتوا:**
- ۱۸ task تقسیم‌بندی شده در ۵ بخش
- توضیحات تکنیکال هر task
- Checklist برای هر task
- مراجع و لینک‌های مفید

**زمان مطالعه:** ۱۵ دقیقه

---

### 3. [DEPLOYMENT.md](./DEPLOYMENT.md) — راهنمای دیپلوی
**برای چه کسی:** DevOps، توسعه‌دهندگان
**محتوا:**
- دستورات build و deploy
- تنظیمات production
- Smoke tests
- WordPress plugin setup

**زمان مطالعه:** ۱۰ دقیقه

---

## 🏗️ معماری سیستم

```
┌─────────────────────────────────────────────────────────────┐
│                     AI Print Platform                        │
└─────────────────────────────────────────────────────────────┘

┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐
│   Frontend       │      │   Backend API    │      │   WordPress      │
│   (Next.js)      │◄────►│   (NestJS)       │◄────►│   Plugin         │
│                  │      │                  │      │                  │
│  - Dashboard     │      │  - REST API      │      │  - Order Form    │
│  - Orders        │      │  - BullMQ        │      │  - Webhook       │
│  - Jobs          │      │  - AI Providers  │      │  - Settings      │
│  - Providers     │      │  - Storage       │      │                  │
└──────────────────┘      └──────────────────┘      └──────────────────┘
         │                         │                         │
         │                         │                         │
         ▼                         ▼                         ▼
┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐
│   PostgreSQL     │      │   Redis          │      │   MinIO          │
│   (Database)     │      │   (Queue)        │      │   (Storage)      │
└──────────────────┘      └──────────────────┘      └──────────────────┘
```

---

## 🔄 Data Flow

```
1. User creates order (WordPress or Dashboard)
   ↓
2. Order saved to PostgreSQL
   ↓
3. Jobs created and queued in Redis (BullMQ)
   ↓
4. Workers process jobs (AI generation)
   ↓
5. Output files saved to MinIO
   ↓
6. Webhook sent to WordPress (optional)
   ↓
7. User downloads files from Dashboard
```

---

## 📦 Components

### Frontend (`apps/ai-print`)
- **Tech:** Next.js 16, React 19, TypeScript
- **UI:** Tailwind CSS v4 (نیاز به Metronic)
- **Auth:** NextAuth.js v4
- **State:** React Query + Zustand
- **Port:** 3014 (production)

### Backend API (`services/ai-print-api`)
- **Tech:** NestJS 11, TypeScript
- **Database:** Prisma ORM + PostgreSQL
- **Queue:** BullMQ + Redis
- **Storage:** MinIO (S3-compatible)
- **AI:** OpenAI, Gemini, GapGPT
- **Port:** 4010 (production)

### WordPress Plugin (`plugins/ai-print-wp`)
- **Tech:** PHP 8.1+
- **Purpose:** Order submission form
- **Integration:** REST API + Webhooks

---

## 🚀 Quick Start

### Development
```bash
# Install dependencies
pnpm install

# Start dev services (PostgreSQL, Redis, MinIO)
pnpm docker:up

# Start frontend
pnpm dev:ai-print

# Start backend API
pnpm dev:ai-print-api
```

### Production Build
```bash
# Build and push images (on laptop)
./scripts/build-and-push.sh all

# Deploy (on server)
./scripts/deploy.sh all
```

---

## 🐛 مشکلات شناخته شده

### ❌ Backend API کار نمی‌کند
- **علت:** Dockerfile.api از `host.docker.internal` استفاده می‌کند
- **راه‌حل:** Task 1.1 در TASKS.md

### ❌ Frontend به API متصل نمی‌شود
- **علت:** Environment variables و proxy route
- **راه‌حل:** Task 2.1 در TASKS.md

### ⚠️ UI ساده است
- **علت:** بدون Metronic components
- **راه‌حل:** Tasks 2.2-2.6 در TASKS.md

**برای جزئیات بیشتر:** [ISSUES_SUMMARY.md](./ISSUES_SUMMARY.md)

---

## 📊 Database Schema

### Frontend Schema (`packages/core/database/prisma/ai-print/schema.prisma`)
```prisma
- User (authentication)
- OTP (phone verification)
```

### Backend Schema (`services/ai-print-api/prisma/schema.prisma`)
```prisma
- Tenant (multi-tenancy)
- Order (print orders)
- Job (processing jobs)
- OutputFile (generated files)
- PricingRule (pricing logic)
- InputFile (uploaded files)
```

**⚠️ مشکل:** دو schema جدا هستند و sync نیستند (Task 1.3)

---

## 🔐 Environment Variables

### Frontend (`.env.production`)
```bash
AI_PRINT_DATABASE_URL=postgresql://...
AIPRINT_NEXTAUTH_URL=https://ai.aatilis.ir
AIPRINT_PUBLIC_API_BASE_URL=https://api.ai.aatilis.ir
AIPP_API_BASE_URL=http://ai-print-api:4010
AIPP_API_TOKEN=your-secret-token
```

### Backend (`.env.production`)
```bash
AIP_DATABASE_URL=postgresql://...
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password
MINIO_ENDPOINT=minio
MINIO_PORT=9000
MINIO_ROOT_USER=minioadmin
MINIO_ROOT_PASSWORD=your-minio-password
AIPRINT_MINIO_BUCKET=aip-assets
```

**برای لیست کامل:** `.env.production.example`

---

## 🧪 Testing

### Backend API
```bash
# Unit tests
pnpm --filter @atlas/ai-print-api test

# E2E tests
pnpm --filter @atlas/ai-print-api test:e2e

# Coverage
pnpm --filter @atlas/ai-print-api test:cov
```

### Smoke Test
```bash
bash services/ai-print-api/scripts/smoke-e2e.sh
```

---

## 📈 Monitoring

### Health Checks
```bash
# API liveness
curl http://localhost:4010/api/v1/health/live

# API readiness
curl http://localhost:4010/api/v1/health/ready

# Provider connectivity
curl http://localhost:4010/api/v1/health/providers
```

### Logs
```bash
# Frontend logs
docker logs atlas-ai-print-prod

# Backend logs
docker logs atlas-ai-print-api-prod

# All services
docker compose -f docker-compose.prod.yml logs -f
```

---

## 🔗 API Endpoints

### Dashboard
- `GET /api/v1/dashboard/analytics` — آمار کلی
- `GET /api/v1/dashboard/metrics` — وضعیت صف
- `GET /api/v1/dashboard/providers/health` — سلامت providerها

### Orders
- `GET /api/v1/orders` — لیست سفارشات
- `POST /api/v1/orders` — ثبت سفارش جدید
- `GET /api/v1/orders/:id` — جزئیات سفارش
- `PATCH /api/v1/orders/:id` — بروزرسانی سفارش

### Jobs
- `GET /api/v1/jobs` — لیست jobها
- `GET /api/v1/jobs/:id` — جزئیات job
- `POST /api/v1/jobs/:id/retry` — تلاش مجدد

**برای مستندات کامل API:** (نیاز به Task 4.3)

---

## 🤝 Contributing

### Workflow
1. خواندن `ISSUES_SUMMARY.md` برای درک مشکلات
2. انتخاب یک task از `TASKS.md`
3. خواندن `docs/core/AGENT_TEMPLATE.md` (برای UI tasks)
4. بررسی implementation مشابه در etebar
5. پیاده‌سازی و تست محلی
6. Commit با conventional commit format

### Commit Format
```
feat(ai-print): add Metronic UI components
fix(ai-print-api): correct Dockerfile NPM registry
docs(ai-print): update deployment guide
```

---

## 📞 Support

- **مستندات پروژه:** `docs/ai-print-platform/`
- **مستندات Etebar:** `docs/etebar/`
- **Metronic Guidelines:** `docs/core/AGENT_TEMPLATE.md`
- **Project Root:** `README.md`

---

## 📝 License

Private — Atlas Platform Internal
