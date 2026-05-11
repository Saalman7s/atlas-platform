# AI Print Platform — Development Notes

> آخرین بروزرسانی: ۲۲ اردیبهشت ۱۴۰۴

---

## ✅ تغییرات اعمال شده

### 1. Backend API (ai-print-api)

**مشکلات حل شده:**
- ✅ TypeScript build error: `ignoreDeprecations: "6.0"` → `"5.0"` در `packages/tsconfig.base.json`
- ✅ NestJS build path: حذف `tsconfig.build.json` و استفاده از `tsconfig.json`
- ✅ Output path: `dist/services/ai-print-api/src/main.js` (به جای `dist/main.js`)
- ✅ Docker command: تصحیح در `docker-compose.dev.yml`

**فایل‌های تغییر یافته:**
- `packages/tsconfig.base.json` — `ignoreDeprecations: "5.0"`
- `services/ai-print-api/nest-cli.json` — حذف `tsConfigPath`
- `services/ai-print-api/tsconfig.build.json` — حذف شد
- `docker-compose.dev.yml` — command به `node dist/services/ai-print-api/src/main.js`

**نتیجه:**
```bash
✅ API در dev کار می‌کند: http://localhost:4010
✅ Health check: http://localhost:4010/api/v1/health/live
✅ Logs: "Nest application successfully started"
```

---

### 2. Production Dockerfile (Dockerfile.api)

**تغییرات:**
- ✅ اضافه کردن `ARG NPM_REGISTRY` در stage 1 و 2
- ✅ جایگزینی `host.docker.internal:8081` با `${NPM_REGISTRY}`
- ✅ تغییر healthcheck از `wget` به `curl`

**فایل‌های تغییر یافته:**
- `docker/prod/Dockerfile.api` — خطوط 3, 21, 96

---

### 3. Docker Compose Production

**تغییرات:**
- ✅ اضافه کردن `REDIS_PASSWORD: "${REDIS_PASSWORD}"`
- ✅ تصحیح `AI_PROVIDER_MOCK` → `AIPRINT_AI_PROVIDER_MOCK`

**فایل‌های تغییر یافته:**
- `docker-compose.prod.yml` — environment سرویس `ai-print-api`

---

## 🧪 تست Development

```bash
# بررسی وضعیت containers
docker ps --filter "name=atlas"

# تست API health
curl http://localhost:4010/api/v1/health/live

# تست Frontend
curl -I http://localhost:3004

# بررسی logs
docker logs --tail 50 atlas-ai-print-api-dev
```

---

## 🚀 تست Production Build

```bash
# Build API image
./scripts/build-and-push.sh ai-print-api

# Build Frontend image
./scripts/build-and-push.sh ai-print

# Deploy (روی سرور)
./scripts/deploy.sh all
```

---

## 📝 کارهای باقی‌مانده

### Backend
- ⬜ Task 1.3 — یکسان‌سازی database schema
- ⬜ Task 1.5 — اضافه کردن migration به deploy.sh

### Frontend
- ⬜ Task 2.1 — تصحیح API proxy route
- ⬜ Task 2.2-2.6 — بازطراحی UI با Metronic

### Deployment
- ⬜ Task 3.2 — تصحیح deploy.sh
- ⬜ Task 3.3 — ایجاد seed script

---

## 🐛 مشکلات شناخته شده

1. **NestJS Build Path:**
   - NestJS از monorepo root compile می‌کند
   - Output: `dist/services/ai-print-api/src/main.js`
   - راه‌حل: command در docker-compose باید مسیر کامل داشته باشد

2. **TypeScript ignoreDeprecations:**
   - TypeScript 6.0.3 فقط `"5.0"` را قبول می‌کند
   - `"6.0"` خطا می‌دهد

3. **UI ساده:**
   - Frontend از Metronic استفاده نمی‌کند
   - نیاز به بازطراحی کامل طبق etebar

---

## 📚 مراجع

- [TASKS.md](./TASKS.md) — لیست کامل tasks
- [ISSUES_SUMMARY.md](./ISSUES_SUMMARY.md) — خلاصه مشکلات
- [DEPLOYMENT.md](./DEPLOYMENT.md) — راهنمای deployment
- [Etebar Template](../core/AGENT_TEMPLATE.md) — راهنمای Metronic UI
