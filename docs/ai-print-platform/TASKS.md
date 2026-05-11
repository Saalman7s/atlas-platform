# AI Print Platform — Tasks & Issues

> آخرین بروزرسانی: ۲۲ اردیبهشت ۱۴۰۴

---

## وضعیت کلی

پلتفرم AI Print شامل دو بخش اصلی است:
- **Frontend (Next.js):** `apps/ai-print` — رابط کاربری داشبورد
- **Backend (NestJS):** `services/ai-print-api` — REST API + BullMQ workers

**مشکلات اصلی:**
1. ❌ Backend API در production به درستی اجرا نمی‌شود (کانتینر crash می‌کند)
2. ❌ Frontend به API متصل نمی‌شود و داده‌ها نمایش داده نمی‌شوند
3. ❌ Scripts دیپلوی (`build-and-push.sh` و `deploy.sh`) برای ai-print کامل نیستند
4. ⚠️  UI ساده و ناقص است (نیاز به Metronic components مانند etebar)
5. ⚠️  مستندات ناقص و پراکنده است

---

## بخش ۱: مشکلات Backend (ai-print-api) — اولویت بالا ⚠️

### Task 1.1 — تصحیح Docker Build برای API
**وضعیت:** ✅ DONE

**مشکل:**
- `docker/prod/Dockerfile.api` از `host.docker.internal:8081` استفاده می‌کند که در production روی سرور کار نمی‌کند
- باید از `ARG NPM_REGISTRY` مانند `Dockerfile` اصلی استفاده کند

**اقدامات:**
- [x] تصحیح `Dockerfile.api` خط 3 و 21: جایگزینی `host.docker.internal:8081` با `${NPM_REGISTRY}`
- [x] اضافه کردن `ARG NPM_REGISTRY=http://192.168.1.72:8081/repository/npm/` در ابتدای stage 1 و 2
- [x] تغییر healthcheck از `wget` به `curl`

---

### Task 1.2 — تصحیح Environment Variables در Production
**وضعیت:** ✅ DONE

**مشکل:**
- `docker-compose.prod.yml` برای `ai-print-api` متغیر `REDIS_PASSWORD` را pass نمی‌کند
- API نیاز به `REDIS_PASSWORD` برای اتصال به Redis دارد (در کد موجود است)

**اقدامات:**
- [x] اضافه کردن `REDIS_PASSWORD: "${REDIS_PASSWORD}"` به `environment` سرویس `ai-print-api`
- [x] تصحیح نام متغیر `AI_PROVIDER_MOCK` به `AIPRINT_AI_PROVIDER_MOCK`

---

### Task 1.3 — تصحیح Database Schema Path در API
**وضعیت:** ⬜ TODO

**مشکل:**
- API از schema جداگانه در `services/ai-print-api/prisma/schema.prisma` استفاده می‌کند
- این schema با schema اصلی در `packages/core/database/prisma/ai-print/schema.prisma` متفاوت است
- Frontend از `@prisma/ai-print-client` استفاده می‌کند که از schema اصلی generate می‌شود

**اقدامات:**
- [ ] تصمیم‌گیری: آیا API باید از schema مشترک استفاده کند یا schema جداگانه؟
- [ ] **گزینه A (توصیه می‌شود):** استفاده از schema مشترک
  - تغییر `services/ai-print-api/prisma/schema.prisma` به symlink به `packages/core/database/prisma/ai-print/schema.prisma`
  - تغییر `datasource.url` به `env("AI_PRINT_DATABASE_URL")` در schema اصلی
  - تغییر `PrismaService` برای استفاده از `@prisma/ai-print-client`
- [ ] **گزینه B:** نگهداری schema جداگانه
  - همگام‌سازی دستی models بین دو schema
  - تغییر frontend برای استفاده از API به جای Prisma مستقیم
- [ ] بروزرسانی `docker/prod/Dockerfile.api` برای کپی schema صحیح
- [ ] بروزرسانی `entrypoint.api.sh` برای اجرای migration با schema صحیح

---

### Task 1.4 — تصحیح Health Check Endpoint
**وضعیت:** ✅ DONE

**مشکل:**
- Health check در `docker-compose.prod.yml` از `wget` استفاده می‌کند اما `wget` در image نصب نیست
- ممکن است endpoint `/api/v1/health/live` در دسترس نباشد

**اقدامات:**
- [x] تغییر healthcheck به `curl` در `Dockerfile.api`
- [x] تست موفق: `curl http://localhost:4010/api/v1/health/live` → `{"ok":true,"service":"api"}`
- [x] API در dev با موفقیت start شد

---

### Task 1.5 — اضافه کردن AI Print API به Deploy Script
**وضعیت:** ⬜ TODO

**مشکل:**
- `scripts/deploy.sh` migration برای `ai-print` frontend را اجرا می‌کند اما برای `ai-print-api` چیزی ندارد
- API نیاز به migration جداگانه دارد

**اقدامات:**
- [ ] اضافه کردن migration برای API در تابع `run_migrations()`:
  ```bash
  echo "🗄️  Running ai-print-api migrations..."
  $COMPOSE run --rm ai-print-api npx prisma migrate deploy --schema /app/prisma/schema.prisma
  ```
- [ ] اضافه کردن seed برای API در تابع `reset_and_seed()` (اختیاری)

---

## بخش ۲: مشکلات Frontend (ai-print) — اولویت متوسط

### Task 2.1 — تصحیح API Proxy Route
**وضعیت:** ⬜ TODO

**مشکل:**
- Frontend از `/api/aipp/[...path]` برای proxy به backend استفاده می‌کند
- متغیر `AIPP_API_BASE_URL` در runtime Next.js در دسترس نیست (فقط build-time)

**اقدامات:**
- [ ] بررسی `apps/ai-print/app/api/aipp/[...path]/route.ts`
- [ ] تصحیح خواندن `AIPP_API_BASE_URL` از environment
- [ ] اضافه کردن logging برای debug اتصال به API
- [ ] تست دستی: `curl http://localhost:3014/api/aipp/dashboard/analytics`

---

### Task 2.2 — اضافه کردن Metronic UI Components
**وضعیت:** ⬜ TODO

**مشکل:**
- UI فعلی ساده و بدون استفاده از Metronic است
- نیاز به consistency با etebar و payroll

**اقدامات:**
- [ ] کپی `components/ui/` از etebar به ai-print
- [ ] کپی `components/common/` (Container, Toolbar, EmptyState, etc.)
- [ ] بروزرسانی `tailwind.config.ts` برای استفاده از Metronic theme
- [ ] کپی `globals.css` از etebar (Metronic CSS imports)
- [ ] اضافه کردن فونت Vazirmatn

---

### Task 2.3 — بازطراحی Dashboard Page با Metronic
**وضعیت:** ⬜ TODO

**الگو:** `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-admin/dashboard/`

**اقدامات:**
- [ ] استفاده از `Container` و `Toolbar` برای layout
- [ ] استفاده از `Card` components از Metronic
- [ ] اضافه کردن charts (اختیاری)
- [ ] استفاده از `Badge` برای status indicators
- [ ] RTL: استفاده از `start`/`end` به جای `left`/`right`

---

### Task 2.4 — بازطراحی Orders List Page
**وضعیت:** ⬜ TODO

**الگو:** `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/`

**اقدامات:**
- [ ] کپی `list-toolbar.tsx` از etebar
- [ ] استفاده از `@tanstack/react-table` برای جدول
- [ ] اضافه کردن search/filter functionality
- [ ] اضافه کردن pagination
- [ ] اضافه کردن bulk actions (اختیاری)

---

### Task 2.5 — بازطراحی Order Detail Page
**وضعیت:** ⬜ TODO

**الگو:** `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/`

**اقدامات:**
- [ ] ایجاد `app/dashboard/orders/[id]/page.tsx`
- [ ] استفاده از tabs برای نمایش Jobs, Files, Logs
- [ ] اضافه کردن timeline برای order status
- [ ] اضافه کردن action buttons (Cancel, Retry, Download)

---

### Task 2.6 — بهبود AppShell Layout
**وضعیت:** ⬜ TODO

**مشکل:**
- Layout فعلی ساده است و با etebar consistency ندارد

**اقدامات:**
- [ ] کپی `components/layout/header.tsx` از etebar
- [ ] کپی `components/layout/sidebar.tsx` از etebar
- [ ] اضافه کردن user menu با avatar
- [ ] اضافه کردن theme toggle (dark/light)
- [ ] اضافه کردن notifications dropdown (اختیاری)

---

## بخش ۳: مشکلات Scripts و Deployment — اولویت بالا ⚠️

### Task 3.1 — تصحیح build-and-push.sh برای AI Print
**وضعیت:** ⬜ TODO

**مشکل:**
- Script فعلی برای ai-print کار می‌کند اما برای ai-print-api نیاز به تصحیح دارد

**اقدامات:**
- [ ] بررسی `build_api()` function
- [ ] اضافه کردن `--build-arg NPM_REGISTRY` به `docker build` برای API
- [ ] تست build: `./scripts/build-and-push.sh ai-print-api`
- [ ] تست build کامل: `./scripts/build-and-push.sh all`

---

### Task 3.2 — تصحیح deploy.sh برای AI Print
**وضعیت:** ⬜ TODO

**مشکل:**
- Script migration برای ai-print-api ندارد
- Script seed برای ai-print ندارد

**اقدامات:**
- [ ] اضافه کردن migration برای ai-print-api (Task 1.5)
- [ ] اضافه کردن seed برای ai-print در `reset_and_seed()`:
  ```bash
  echo "🌱 Seeding ai-print demo data..."
  node_modules/.bin/esbuild packages/core/database/prisma/ai-print/seed.ts \
    --bundle --platform=node --target=node18 --format=cjs \
    --external:@prisma/ai-print-client \
    --outfile=/tmp/seed-ai-print-bundled.js
  docker cp /tmp/seed-ai-print-bundled.js atlas-ai-print-prod:/app/seed.js
  docker exec atlas-ai-print-prod node /app/seed.js
  ```

---

### Task 3.3 — ایجاد Seed Script برای AI Print
**وضعیت:** ⬜ TODO

**مشکل:**
- `packages/core/database/prisma/ai-print/seed.ts` وجود ندارد

**اقدامات:**
- [ ] ایجاد `seed.ts` با demo data:
  - 1 User (admin)
  - 1 Tenant (default)
  - 2-3 Orders (مختلف status)
  - 5-10 Jobs
  - چند OutputFile
- [ ] تست seed محلی: `pnpm --filter @atlas/database db:seed:ai-print`

---

## بخش ۴: مستندات — اولویت پایین

### Task 4.1 — بروزرسانی DEPLOYMENT.md
**وضعیت:** ⬜ TODO

**اقدامات:**
- [ ] اضافه کردن بخش troubleshooting
- [ ] اضافه کردن نمونه `.env.production` کامل
- [ ] اضافه کردن دستورات verify برای هر سرویس
- [ ] اضافه کردن common errors و راه‌حل‌ها

---

### Task 4.2 — ایجاد README.md برای AI Print
**وضعیت:** ⬜ TODO

**اقدامات:**
- [ ] ایجاد `docs/ai-print-platform/README.md`
- [ ] توضیح architecture (Frontend + Backend + WordPress Plugin)
- [ ] توضیح data flow (Order → Job → OutputFile)
- [ ] لیست API endpoints
- [ ] لیست environment variables

---

### Task 4.3 — ایجاد API.md
**وضعیت:** ⬜ TODO

**اقدامات:**
- [ ] مستندسازی تمام endpoints
- [ ] نمونه request/response برای هر endpoint
- [ ] توضیح authentication (Bearer token)
- [ ] توضیح webhook flow

---

## بخش ۵: بهبودهای آینده — اولویت پایین

### Task 5.1 — اضافه کردن Tests برای API
**وضعیت:** ⬜ TODO

**اقدامات:**
- [ ] Unit tests برای services
- [ ] E2E tests برای endpoints
- [ ] Integration tests برای BullMQ workers

---

### Task 5.2 — اضافه کردن Monitoring و Logging
**وضعیت:** ⬜ TODO

**اقدامات:**
- [ ] اضافه کردن structured logging
- [ ] اضافه کردن metrics (Prometheus)
- [ ] اضافه کردن tracing (OpenTelemetry)

---

### Task 5.3 — بهبود Error Handling
**وضعیت:** ⬜ TODO

**اقدامات:**
- [ ] استانداردسازی error responses
- [ ] اضافه کردن error codes
- [ ] بهبود error messages برای کاربر

---

## نکات کلی

### قبل از شروع هر Task:
1. خواندن `docs/core/AGENT_TEMPLATE.md` (برای UI tasks)
2. بررسی implementation مشابه در etebar
3. تست محلی قبل از commit

### Workflow توصیه شده:
1. **فاز ۱ (هفته ۱):** Tasks 1.1 تا 1.5 + Task 3.1 (Backend stability)
2. **فاز ۲ (هفته ۲):** Tasks 2.1 تا 2.3 (Frontend basics)
3. **فاز ۳ (هفته ۳):** Tasks 2.4 تا 2.6 (Frontend polish)
4. **فاز ۴ (هفته ۴):** Tasks 3.2, 3.3, 4.1 (Deployment & docs)

### Testing Checklist:
- [ ] Build محلی موفق: `pnpm build`
- [ ] Typecheck موفق: `cd apps/ai-print && npx tsc --noEmit`
- [ ] Docker build موفق: `./scripts/build-and-push.sh ai-print`
- [ ] Docker build موفق: `./scripts/build-and-push.sh ai-print-api`
- [ ] Health checks موفق در production
- [ ] Frontend به API متصل می‌شود
- [ ] Dashboard data نمایش داده می‌شود

---

## مراجع

- **Etebar Implementation:** `docs/etebar/IMPLEMENTATION_MAP.md`
- **Metronic Guidelines:** `docs/core/AGENT_TEMPLATE.md`
- **Deployment Guide:** `docs/ai-print-platform/DEPLOYMENT.md`
- **Project Structure:** `README.md`
