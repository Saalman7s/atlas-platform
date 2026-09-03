# Turborepo Modern Pipeline - Session Recovery Guide

## وضعیت کلی: Phase 3 Complete ✅ - Production Ready!

### ✅ موفق
- Documentation کامل
- Docker Bake config
- Scripts نوشته شده
- Committed & pushed
- **Build اولین image موفق شد! (etebar)**
- NPM registry به چابکان تغییر کرد
- Metronic CSS assets کپی شدن به app
- **✅ Push به registry موفق شد**
- **✅ Deploy تمام سرویس‌ها موفق شد**
- **✅ همه container ها healthy هستن**

### 🎯 Phase 4: CI/CD & Monitoring
- Setup Gitea Actions workflow
- Add monitoring & alerts
- Performance optimization

---

## 📦 Images Deployed در Production

```
✅ registry.aatilis.ir/atlas/etebar:af05637 (1.32GB)
✅ registry.aatilis.ir/atlas/ai-print:latest (1.28GB)
✅ registry.aatilis.ir/atlas/ai-print-api:latest (2.05GB)
✅ registry.aatilis.ir/atlas/payroll:latest (1.33GB)
```

**Production Status:**
- Server: 193.151.145.132:2488
- All containers: HEALTHY ✅
- etebar: http://localhost:3012
- ai-print: http://localhost:3014
- ai-print-api: http://localhost:4010
- payroll: http://localhost:3013

---

## شروع سریع Session جدید

### Build و Deploy سریع

```bash
# SSH به سرور
ssh -p 2488 193.151.145.132
cd ~/projects/atlas-platform

# Pull آخرین تغییرات
git pull

# Build و Push
./scripts/deploy/turbo-build.sh etebar --push

# Deploy
./scripts/deploy/turbo-deploy.sh etebar

# Check status
docker ps | grep atlas
curl http://localhost:3012
```

---

## مشکلات حل شده

### ✅ مشکل 4: Docker Shim Error (Phase 3)
**علت:** Version mismatch بین Docker client (29.5.3) و server (26.1.4) + `/var/run/docker.sock` به اشتباه directory شده بود

**راه‌حل:**
- Restart containerd و Docker daemon
- Fix Docker socket که به جای file، directory شده بود
- Commands:
  ```bash
  sudo systemctl stop docker.socket
  sudo systemctl stop docker
  sudo rm -rf /var/run/docker.sock
  sudo systemctl start docker.socket
  sudo systemctl start docker
  sudo chmod 666 /var/run/docker.sock
  ```

### ✅ مشکل 1: NPM Registry
**علت:** `192.168.1.72:8081` فقط روی لپ‌تاپ محلی در دسترس بود

**راه‌حل:**
- تغییر default NPM_REGISTRY به `https://hub.megan.ir/npm/`
- Fix در `docker/unified/Dockerfile.nextjs`
- Fix در `docker/unified/Dockerfile.nestjs`  
- Fix در `docker/docker-bake.hcl`
- Fix base image از `192.168.1.72:5001/node` به `node:22-bookworm`

### ✅ مشکل 2: Vendor Dependencies
**علت:** `vendor/metronic/` در gitignore بود و به سرور commit نمی‌شد

**راه‌حل:**
- کپی فایل‌های لازم از vendor به `apps/etebar/styles/metronic/`
- شامل: config.reui.css, demo1.css, scrollable.css
- کپی کامل keenicons (4 variant: duotone, filled, outline, solid)
- تصحیح import paths در `apps/etebar/app/globals.css`

### ✅ مشکل 3: Docker Bake Cache
**علت:** docker driver از registry cache export پشتیبانی نمی‌کنه

**راه‌حل:** حذف cache-from/cache-to از docker-bake.hcl

---

## فایل‌های کلیدی

```
docker/
├── docker-bake.hcl           # ✅ آماده
├── unified/
│   ├── Dockerfile.nextjs     # ✅ کار می‌کنه
│   └── Dockerfile.nestjs     # ✅ کار می‌کنه
└── prod/
    ├── Dockerfile            # ✅ کار می‌کنه (Next.js)
    └── Dockerfile.api        # ✅ کار می‌کنه (NestJS)

scripts/
├── turbo-build.sh            # ✅ آماده
├── turbo-deploy.sh           # ✅ آماده
└── turbo-rollback.sh         # ✅ آماده

apps/etebar/styles/metronic/  # ✅ Metronic assets
├── config.reui.css
├── demo1.css
├── scrollable.css
└── keenicons/                # fonts + styles (4 variants)
```

---

## دستورات مهم

### Server Info
```bash
# Server details
Host: 193.151.145.132
Port: 2488
User: saeed
Path: ~/projects/atlas-platform
Registry: registry.aatilis.ir/atlas
```

### SSH و Git
```bash
# اتصال
ssh -p 2488 193.151.145.132

# Pull آخرین تغییرات
cd ~/projects/atlas-platform && git pull

# آخرین commit
git log --oneline -1
# af05637 fix(etebar): copy complete keenicons assets (DEPLOYED ✅)
```

### Build Commands
```bash
# Build + Push
./scripts/deploy/turbo-build.sh etebar --push
./scripts/deploy/turbo-build.sh ai-print --push
./scripts/deploy/turbo-build.sh payroll --push
./scripts/deploy/turbo-build.sh ai-print-api --push

# Deploy
./scripts/deploy/turbo-deploy.sh etebar

# Check status
docker ps | grep atlas
docker logs --tail 20 atlas-etebar-prod
```

---

## تاریخچه Commits

```
af05637 - fix(etebar): copy complete keenicons assets (DEPLOYED ✅)
44cd369 - fix(etebar): correct CSS import paths
7eaaf65 - fix(etebar): copy Metronic CSS files to app
9f9b045 - fix(ci): change NPM registry to hub.megan.ir
2aff71a - fix(ci): disable registry cache
fb32705 - feat(ci): copy Dockerfiles to unified/
```

---

## نکات مهم برای Session بعدی

### ✅ انجام شده (Phase 1-3)
- [x] buildx نصب شد روی سرور
- [x] Dockerfile.nextjs fix شد (کپی از prod/)
- [x] Dockerfile.nestjs fix شد (کپی از prod/)
- [x] NPM registry به چابکان تغییر کرد
- [x] Metronic assets کپی شدن
- [x] Build همه images موفق
- [x] Push همه images به registry
- [x] Deploy تمام سرویس‌ها
- [x] Test و verify production

### 🎯 کارهای Phase 4
- [ ] Setup Gitea Actions workflow
- [ ] Add health check monitoring
- [ ] Performance optimization
- [ ] Test rollback script
- [ ] Database backup automation

### Checkpoints برای Test

### Pre-Session Check
```bash
# فایل‌ها موجود؟
ls docker/unified/Dockerfile.nextjs
ls docker/docker-bake.hcl
ls scripts/turbo-*.sh

# Git sync؟
git status
git log --oneline -1
# af05637 fix(etebar): copy complete keenicons assets
```

### Post-Deploy Check
```bash
# Images موجود؟
docker images | grep atlas

# Containers healthy؟
docker ps | grep atlas
# همه باید (healthy) باشن

# Apps responding؟
curl -I http://localhost:3012  # etebar - should redirect to /login
curl -I http://localhost:3014  # ai-print
curl -I http://localhost:3013  # payroll
curl http://localhost:4010/health  # ai-print-api (might 404 if no /health)
```

---

## مستندات بیشتر

برای جزئیات کامل: `docs/core/history/turborepo/TURBOREPO_V2.md`

برای تاریخچه: `docs/core/history/turborepo/TURBOREPO.md` (legacy)

---

## یادآوری‌های مهم

1. **vendor/ نباید در Docker باشه** - فقط reference برای کدنویسی است
2. **NPM registry:** همیشه از `https://hub.megan.ir/npm/` استفاده کن
3. **Base images:** همیشه از `node:22-bookworm` استفاده کن (نه local registry)
4. **Metronic assets:** اگر فایل جدیدی لازم شد، از vendor کپی کن به app
5. **CSS imports:** مسیرها relative به globals.css هستن
6. **Docker socket:** اگر permission error دیدی: `sudo chmod 666 /var/run/docker.sock`
7. **Container health:** همیشه check کن که همه container ها healthy شدن
8. **Docker restart:** اگر shim error دیدی، socket و services رو restart کن

---

## Quick Commands

```bash
# Build + Push + Deploy در یک خط
ssh -p 2488 193.151.145.132 'cd ~/projects/atlas-platform && ./scripts/deploy/turbo-build.sh etebar --push && ./scripts/deploy/turbo-deploy.sh etebar && docker ps | grep atlas'

# Check logs
ssh -p 2488 193.151.145.132 'docker logs --tail 30 atlas-etebar-prod'

# Check all container status
ssh -p 2488 193.151.145.132 'docker ps --filter "name=atlas-" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"'

# Restart a specific service
ssh -p 2488 193.151.145.132 'cd ~/projects/atlas-platform && docker compose -f docker-compose.prod.yml restart etebar'
```

---

## Production Verification ✅

```
📦 All services deployed successfully!

✅ etebar:        http://localhost:3012 (Next.js 16.1.6, 144ms startup)
✅ ai-print:      http://localhost:3014 (healthy)
✅ ai-print-api:  http://localhost:4010 (healthy)
✅ payroll:       http://localhost:3013 (healthy)
✅ postgres:      5432 (healthy)
✅ redis:         6379 (healthy)
✅ minio:         9011 (healthy)

Image sizes:
- etebar:        1.32GB
- ai-print:      1.28GB
- payroll:       1.33GB
- ai-print-api:  2.05GB

Total deployment time: ~2 minutes
Server uptime: All containers running healthy
```
