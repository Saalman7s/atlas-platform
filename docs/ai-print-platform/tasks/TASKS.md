# AI Print Platform — Tasks

> منبع اصلی همه تسک‌های پلتفرم | آخرین بروزرسانی: ۱۴۰۵/۰۴/۱۰

---

## وضعیت کلی

| بخش | وضعیت |
|-----|--------|
| Backend API (NestJS) | ✅ Production — healthy |
| Frontend Dashboard (Next.js) | ✅ Production — در حال اجرا |
| WordPress Plugin | ✅ نصب و connected |
| Deployment (Docker) | ✅ پایدار |
| Tenant Management UI | ✅ تکمیل |
| Provider Settings per Tenant | ✅ تکمیل (بجز دکمه تست اتصال) |
| Model Tier (standard/premium) | ✅ تکمیل |

---

## ✅ تسک‌های تکمیل‌شده

### Backend & Infrastructure

- ✅ **Docker build** — `Dockerfile.api` اصلاح شد (`NPM_REGISTRY` arg، healthcheck به curl)
- ✅ **Environment variables** — `REDIS_PASSWORD` و `AIPRINT_AI_PROVIDER_MOCK` به compose اضافه شد
- ✅ **Database schema** — schema مشترک `@prisma/ai-print-client` بین API و Frontend
- ✅ **Health check endpoint** — `GET /api/v1/health/live` در Dockerfile و compose
- ✅ **Deploy script** — migration برای `ai-print-api` به `scripts/deploy.sh` اضافه شد
- ✅ **pnpm 11 fix** — upgrade از `pnpm@10.33.0` به `pnpm@11.5.0` + `--node-linker=hoisted` در Dockerfile.api
- ✅ **Production deploy** — سرور `193.151.145.132`، دامنه‌های `ai.aatilis.ir` + `api.ai.aatilis.ir`

### Frontend UI

- ✅ **Tailwind v4 / Metronic CSS** — `postcss.config.mjs` ایجاد شد، `@source` paths تنظیم شد
- ✅ **Demo8 Layout** — sidebar، header، toolbar، footer پیاده‌سازی شد
- ✅ **Dashboard page** — 4 KPI card، Queue Status، Provider Health
- ✅ **Orders list page** — Card + CardTable + Badge status
- ✅ **Jobs list page** — Card + CardTable + Badge
- ✅ **Providers page** — 2-column Card grid
- ✅ **Tenants page** — Card-based layout (فقط نمایش، بدون CRUD)
- ✅ **Auth pages** — Login با validation، branded layout
- ✅ **UI components** — button، dropdown-menu، sheet، badge، card، avatar، form، input

### Seed & WordPress

- ✅ **Seed** — کاربر admin با شماره واقعی و رمز قوی (bcrypt)
- ✅ **WordPress plugin** — نصب روی chaapica.ir، API token و webhook secret ست شد
- ✅ **Tenant webhookUrl** — ست شد در DB: `https://chaapica.ir/wp-json/aipp/v1/webhook`
- ✅ **E2E تأیید** — upload→order→process→release→webhook کامل کار می‌کند

---

## 🔲 تسک‌های باقیمانده

### اولویت بالا

#### T-01 — Tenant Management UI ✅
**فایل راهنما:** [`features/TENANT_MANAGEMENT.md`](../features/TENANT_MANAGEMENT.md)

امکان ایجاد، ویرایش و حذف tenant از داشبورد.

**صفحات:**
- [x] `dashboard/tenants/page.tsx` — لیست tenants با دکمه "افزودن"
- [x] `dashboard/tenants/new/page.tsx` — پیاده‌سازی به صورت `TenantAddDialog` در page اصلی
- [x] `dashboard/tenants/[id]/page.tsx` — جزئیات و ویرایش tenant

**API endpoints لازم (پیاده‌سازی شده به صورت Server Actions):**
- [x] `POST /api/v1/tenants` — `createTenant` server action
- [x] `PATCH /api/v1/tenants/:id` — `updateTenant` + `rotateTenantToken` server actions
- [x] `DELETE /api/v1/tenants/:id` — `deleteTenant` server action

**فیلدهای فرم:**
- [x] نام tenant (name)
- [x] slug (auto-generate از name)
- [x] API Token (auto-generate، نمایش یک‌بار پس از ایجاد)
- [x] Webhook URL
- [x] Webhook Secret (auto-generate)

---

#### T-02 — Provider Settings per Tenant
**فایل راهنما:** [`features/PROVIDER_SETTINGS.md`](../features/PROVIDER_SETTINGS.md)

هر tenant API key مختص خودش را داشته باشد تا از اعتبار هوش مصنوعی خودش استفاده کند.

**مدل DB (migration لازم):**
```prisma
model TenantProviderConfig {
  id         String   @id @default(cuid())
  tenantId   String
  provider   String   // "openai" | "gapgpt" | "gemini" | "stability"
  apiKey     String   // رمزنگاری‌شده در DB
  model      String?  // override model
  isEnabled  Boolean  @default(true)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  tenant     Tenant   @relation(fields: [tenantId], references: [id])
  @@unique([tenantId, provider])
}
```

**API endpoints (پیاده‌سازی شده به صورت Server Actions):**
- [x] `GET /api/v1/tenants/:id/providers` — `getProviderConfigs` server action
- [x] `PUT /api/v1/tenants/:id/providers/:provider` — `upsertProviderConfig` server action
- [x] `DELETE /api/v1/tenants/:id/providers/:provider` — `deleteProviderConfig` server action

**UI (در صفحه tenant detail):**
- [x] Tab "Provider Keys" در `dashboard/tenants/[id]/page.tsx`
- [x] Card برای هر provider (OpenAI, GapGPT, Gemini, Stability)
- [x] فرم ورود API key با نمایش masked (`sk-***...xxx`)
- [x] Badge وضعیت: "کلید اختصاصی" / "کلید پیش‌فرض"
- [ ] دکمه تست اتصال per provider

**Backend (اتصال به pipeline پردازش):**
- [x] `job-worker.service.ts` — لود `TenantProviderConfig` از DB و پاس به providers
- [x] `provider.interface.ts` — اضافه کردن `tenantApiKeys` و `tenantModels` به `ProcessImageInput`
- [x] هر provider — استفاده از tenant API key به جای env var سراسری

---

### اولویت متوسط

#### T-03 — Order Detail Page
- [ ] `dashboard/orders/[id]/page.tsx` — صفحه جزئیات سفارش
- Tabs: Overview، Jobs، History
- Action buttons: Cancel، Retry، Download TIFF
- Timeline status changes

#### T-04 — API Proxy Route Verify
- [ ] بررسی `apps/ai-print/app/api/aipp/[...path]/route.ts`
- [ ] اطمینان از صحت خواندن `AIPP_API_BASE_URL` در runtime

---

### اولویت پایین

#### T-05 — db:seed:ai-print script ✅
- [x] اضافه کردن `"db:seed:ai-print": "tsx prisma/ai-print/seed.ts"` به `packages/core/database/package.json`
- [x] اضافه کردن seed ai-print به `reset_and_seed()` در `scripts/deploy.sh`

#### T-06 — Charts در Dashboard ✅
- [x] نمودار سفارشات در طول زمان (recharts)
- [x] نمودار استفاده از providerها

#### T-08 — Model Tier (standard / premium) ✅
**هدف:** مشتریان WooCommerce هنگام سفارش، مدل AI (استاندارد / حرفه‌ای) انتخاب می‌کنند و قیمت متفاوت پرداخت می‌کنند.

**تغییرات اعمال‌شده:**
- [x] **Migration** `20260701000002_add_model_tier` — اضافه کردن `modelTier` به `Order` و `premiumModel` به `TenantProviderConfig`
- [x] **Schema** — `Order.modelTier String @default("standard")` و `TenantProviderConfig.premiumModel String?`
- [x] **DTO** `CreateWpOrderDto` — اضافه کردن `modelTier?: 'standard' | 'premium'`
- [x] **Pricing** — `modelTierFee = services.length × 80,000 تومان` برای tier حرفه‌ای
- [x] **Job Worker** — اگر `modelTier=premium`، از `premiumModel` در `TenantProviderConfig` استفاده می‌کند
- [x] **Prompt** — مدل premium → `qualityTier='premium'` در prompt engine
- [x] **UI** — فیلدهای "مدل استاندارد" و "مدل حرفه‌ای" در Provider Keys tab

---

#### T-07 — Advanced Orders Filter ✅
- [x] Search input در CardToolbar
- [x] فیلتر بر اساس status
- [x] Pagination (از قبل در FE3-4 پیاده شده بود)

---

## 📝 نکات فنی

### پورت‌ها
| سرویس | پورت Container | پورت Host |
|--------|---------------|-----------|
| ai-print (Next.js) | 3000 | 127.0.0.1:3014 |
| ai-print-api (NestJS) | 4010 | 127.0.0.1:4010 |

### دامنه‌ها (production)
- Dashboard: `https://ai.aatilis.ir` → nginx → `127.0.0.1:3014`
- API: `https://api.ai.aatilis.ir` → nginx → `127.0.0.1:4010`

### Container names
- `atlas-ai-print-prod`
- `atlas-ai-print-api-prod`

### پیچیدگی pnpm 11
در `docker/prod/Dockerfile.api` از `--node-linker=hoisted` استفاده می‌شود چون pnpm 11 به صورت پیش‌فرض strict isolation دارد و symlink‌ها را در root `node_modules` نمی‌گذارد.
