# AI Print Platform — خلاصه مشکلات و اولویت‌ها

> تاریخ: ۲۲ اردیبهشت ۱۴۰۴

---

## 🔴 مشکلات بحرانی (باید فوراً حل شوند)

### 1. Backend API کار نمی‌کند
**وضعیت:** ✅ حل شد

**علت:**
- `Dockerfile.api` از `host.docker.internal:8081` استفاده می‌کند که در production کار نمی‌کند
- متغیرهای محیطی ناقص است (`REDIS_PASSWORD` و سایر متغیرها)
- Health check از `wget` استفاده می‌کند که در image نیست

**راه‌حل:**
- ✅ Task 1.1: تصحیح Dockerfile.api
- ✅ Task 1.2: اضافه کردن متغیرهای محیطی
- ✅ Task 1.4: تصحیح health check

**نتیجه:** API در dev کار می‌کند (`http://localhost:4010/api/v1/health/live`)

---

### 2. Schema Database مشکل دارد
**وضعیت:** ✅ حل شد

**علت:**
- API از schema جداگانه استفاده می‌کند (`services/ai-print-api/prisma/schema.prisma`)
- Frontend از schema دیگری استفاده می‌کند (`packages/core/database/prisma/ai-print/schema.prisma`)
- این دو schema sync نیستند

**راه‌حل:**
- ✅ Task 1.3: ادغام schemas و استفاده از `@prisma/ai-print-client` مشترک

**نتیجه:** Frontend و Backend از یک schema و یک client استفاده می‌کنند.

---

### 3. Scripts دیپلوی ناقص است
**وضعیت:** ✅ حل شد

**علت:**
- `deploy.sh` migration برای ai-print-api ندارد
- `build-and-push.sh` برای API نیاز به تصحیح دارد

**راه‌حل:**
- ✅ Task 1.5: اضافه کردن migration به deploy.sh
- ⬜ Task 3.1: تصحیح build-and-push.sh (در صورت نیاز)

**نتیجه:** Migration برای API در deploy script اضافه شد.

---

## 🟡 مشکلات مهم (باید در اولویت بعدی حل شوند)

### 4. Frontend به API متصل نمی‌شود
**علت:**
- Proxy route مشکل دارد
- متغیرهای محیطی در runtime در دسترس نیستند

**راه‌حل:**
- Task 2.1: تصحیح API proxy route

---

### 5. UI ساده و ناقص است
**علت:**
- از Metronic components استفاده نمی‌کند
- با etebar و payroll consistency ندارد

**راه‌حل:**
- Task 2.2: اضافه کردن Metronic UI
- Task 2.3: بازطراحی Dashboard
- Task 2.4: بازطراحی Orders List
- Task 2.5: بازطراحی Order Detail
- Task 2.6: بهبود Layout

---

## 🟢 بهبودهای آینده (می‌توانند بعداً انجام شوند)

### 6. مستندات ناقص است
- Task 4.1: بروزرسانی DEPLOYMENT.md
- Task 4.2: ایجاد README.md
- Task 4.3: ایجاد API.md

### 7. Tests وجود ندارد
- Task 5.1: اضافه کردن tests

### 8. Monitoring ندارد
- Task 5.2: اضافه کردن monitoring و logging

---

## 📋 Plan اجرایی پیشنهادی

### هفته ۱: Backend Stability (اولویت بالا)
```
✅ Task 1.1 — تصحیح Dockerfile.api (DONE)
✅ Task 1.2 — تصحیح environment variables (DONE)
✅ Task 1.3 — تصحیح database schema (DONE)
✅ Task 1.4 — تصحیح health check (DONE)
✅ Task 1.5 — اضافه کردن migration به deploy.sh (DONE)
⬜ Task 3.1 — تصحیح build-and-push.sh (در صورت نیاز)
```

**نتیجه:** ✅ Backend API در dev کار می‌کند. Schema یکپارچه شد. Production آماده تست.

---

### هفته ۲: Frontend Basics (اولویت متوسط)
```
✅ Task 2.1 — تصحیح API proxy route
✅ Task 2.2 — اضافه کردن Metronic UI components
✅ Task 2.3 — بازطراحی Dashboard page
```

**نتیجه:** Frontend به API متصل می‌شود و داده‌ها نمایش داده می‌شوند.

---

### هفته ۳: Frontend Polish (اولویت متوسط)
```
✅ Task 2.4 — بازطراحی Orders List page
✅ Task 2.5 — بازطراحی Order Detail page
✅ Task 2.6 — بهبود AppShell layout
```

**نتیجه:** UI کامل و با etebar consistency دارد.

---

### هفته ۴: Deployment & Docs (اولویت پایین)
```
✅ Task 3.2 — تصحیح deploy.sh
✅ Task 3.3 — ایجاد seed script
✅ Task 4.1 — بروزرسانی DEPLOYMENT.md
```

**نتیجه:** Deployment کامل و مستندات به‌روز است.

---

## 🚀 Quick Start برای شروع

### گام ۱: تصحیح Dockerfile.api
```bash
# ویرایش docker/prod/Dockerfile.api
# خط 2: تغییر host.docker.internal:8081 به ${NPM_REGISTRY}
# خط 14: تغییر host.docker.internal:8081 به ${NPM_REGISTRY}
# اضافه کردن ARG NPM_REGISTRY در ابتدای هر stage
```

### گام ۲: تصحیح docker-compose.prod.yml
```yaml
# اضافه کردن به environment سرویس ai-print-api:
REDIS_PASSWORD: "${REDIS_PASSWORD}"
AIPRINT_WEBHOOK_SECRET: "${AIPRINT_WEBHOOK_SECRET}"
AIPRINT_AI_PROVIDER_MOCK: "${AIPRINT_AI_PROVIDER_MOCK}"
```

### گام ۳: تست Build
```bash
./scripts/build-and-push.sh ai-print-api
```

### گام ۴: تست Deploy (روی سرور)
```bash
./scripts/deploy.sh all
docker logs atlas-ai-print-api-prod
curl http://localhost:4010/api/v1/health/live
```

---

## 📊 وضعیت فعلی vs وضعیت مطلوب

| بخش | وضعیت فعلی | وضعیت مطلوب |
|-----|------------|-------------|
| **Backend API** | ✅ کار می‌کند و stable است | ✅ کار می‌کند و stable است |
| **Database Schema** | ✅ یکپارچه شد | ✅ یکپارچه و sync است |
| **Frontend** | ⚠️ کار می‌کند اما به API متصل نیست | ✅ به API متصل و داده‌ها نمایش داده می‌شوند |
| **UI** | ⚠️ ساده و بدون Metronic | ✅ با Metronic و مانند etebar |
| **Deployment** | ✅ Migration اضافه شد | ✅ Scripts کامل و کار می‌کنند |
| **Docs** | ⚠️ ناقص و پراکنده | ✅ کامل و به‌روز |
| **Tests** | ❌ وجود ندارد | ✅ Unit + E2E tests |

---

## 🔗 لینک‌های مفید

- **Task List کامل:** `docs/ai-print-platform/TASKS.md`
- **Deployment Guide:** `docs/ai-print-platform/DEPLOYMENT.md`
- **Etebar Reference:** `docs/etebar/IMPLEMENTATION_MAP.md`
- **Metronic Guidelines:** `docs/core/AGENT_TEMPLATE.md`
