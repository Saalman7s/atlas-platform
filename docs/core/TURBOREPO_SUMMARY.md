# Turborepo Modern Pipeline - Session Recovery Guide

## وضعیت کلی: Phase 2 Complete ✅

### ✅ موفق
- Documentation کامل
- Docker Bake config
- Scripts نوشته شده
- Committed & pushed
- **Build اولین image موفق شد! (etebar)**
- NPM registry به چابکان تغییر کرد
- Metronic CSS assets کپی شدن به app

### 🎯 آماده برای Phase 3
- Push image به registry
- Deploy و test

---

## 📦 Image ساخته شده

```
registry.aatilis.ir/atlas/etebar:af05637
registry.aatilis.ir/atlas/etebar:latest
```

**Build Stats:**
- Compile time: 37.8s
- Static pages: 98
- Image size: ~1.3GB
- Commit: af05637

---

## شروع سریع Session جدید

### Phase 3: Push و Deploy (20 دقیقه)

```bash
# 1. Push به registry
ssh -p 2488 193.151.145.132
cd ~/projects/atlas-platform
./scripts/turbo-build.sh etebar --push

# 2. Deploy
./scripts/turbo-deploy.sh etebar

# 3. Check health
curl http://localhost:3012/api/health
```

---

## مشکلات حل شده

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
git log --oneline -3
# af05637 fix(etebar): copy complete keenicons assets
# 44cd369 fix(etebar): correct CSS import paths
# 7eaaf65 fix(etebar): copy Metronic CSS files to app
```

### Build Commands
```bash
# Bake (buildx نصب شده ✅)
./scripts/turbo-build.sh etebar

# با push
./scripts/turbo-build.sh etebar --push

# Deploy
./scripts/turbo-deploy.sh etebar

# Check container
docker ps | grep etebar
curl http://localhost:3012/api/health
```

---

## تاریخچه Commits

```
af05637 - fix(etebar): copy complete keenicons assets (fonts and all styles)
44cd369 - fix(etebar): correct CSS import paths (one level up, not two)
7eaaf65 - fix(etebar): copy Metronic CSS files to app for Docker build compatibility
9f9b045 - fix(ci): change NPM registry from local to hub.megan.ir for server builds
2aff71a - fix(ci): disable registry cache for docker driver compatibility
fb32705 - feat(ci): copy working Dockerfiles to unified/ for bake compatibility
```

---

## نکات مهم برای Session بعدی

### ✅ انجام شده
- [x] buildx نصب شد روی سرور
- [x] Dockerfile.nextjs fix شد (کپی از prod/)
- [x] Dockerfile.nestjs fix شد (کپی از prod/)
- [x] NPM registry به چابکان تغییر کرد
- [x] Metronic assets کپی شدن
- [x] Build اولین image موفق (etebar)

### 🎯 کارهای باقی‌مانده
- [ ] Push image به registry
- [ ] Deploy container
- [ ] Test health endpoint
- [ ] Build سایر apps (payroll, ai-print, ai-print-api)
- [ ] Setup CI/CD pipeline
- [ ] Test rollback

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

### Post-Build Check
```bash
# Image ساخته شد؟
docker images | grep etebar
# registry.aatilis.ir/atlas/etebar   af05637   ...
# registry.aatilis.ir/atlas/etebar   latest    ...

# Container کار می‌کنه؟
docker run --rm -p 3000:3000 registry.aatilis.ir/atlas/etebar:latest

# Registry push؟
docker push registry.aatilis.ir/atlas/etebar:latest
```

---

## مستندات بیشتر

برای جزئیات کامل: `docs/core/TURBOREPO_V2.md`

برای تاریخچه: `docs/core/TURBOREPO.md` (legacy)

---

## یادآوری‌های مهم

1. **vendor/ نباید در Docker باشه** - فقط reference برای کدنویسی است
2. **NPM registry:** همیشه از `https://hub.megan.ir/npm/` استفاده کن
3. **Base images:** همیشه از `node:22-bookworm` استفاده کن (نه local registry)
4. **Metronic assets:** اگر فایل جدیدی لازم شد، از vendor کپی کن به app
5. **CSS imports:** مسیرها relative به globals.css هستن

---

## Quick Start بعدی

```bash
ssh -p 2488 193.151.145.132 'cd ~/projects/atlas-platform && ./scripts/turbo-build.sh etebar --push && ./scripts/turbo-deploy.sh etebar'
```
