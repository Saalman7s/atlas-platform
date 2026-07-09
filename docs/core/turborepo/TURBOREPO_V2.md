# Turborepo Modern CI/CD Pipeline

## وضعیت فعلی: Phase 2 کامل ✅

### ✅ کارهای انجام شده

- [x] Planning و طراحی معماری
- [x] ایجاد `docker/unified/Dockerfile.nextjs`
- [x] ایجاد `docker/unified/Dockerfile.nestjs`
- [x] ایجاد `docker/docker-bake.hcl`
- [x] ایجاد `scripts/deploy/turbo-build.sh`
- [x] ایجاد `scripts/deploy/turbo-deploy.sh`
- [x] ایجاد `scripts/deploy/turbo-rollback.sh`
- [x] به‌روزرسانی `turbo.json` با tasks جدید
- [x] Commit و push به repository
- [x] نصب buildx روی سرور production
- [x] Fix NPM registry به چابکان
- [x] کپی Metronic assets به app
- [x] **Build موفق اولین image (etebar)** 🎉

### 🎯 Phase 3: Deploy و Test

Image ساخته شده:
```
registry.aatilis.ir/atlas/etebar:af05637
registry.aatilis.ir/atlas/etebar:latest
```

**Build Stats:**
- Compile time: 37.8s
- TypeScript: ✅ Pass
- Static pages: 98
- Image size: ~1.3GB
- Commit: af05637

---

## مشکلات حل‌شده در این Session

### ✅ 1. NPM Registry Issue
**مشکل:** Default registry `http://192.168.1.72:8081/repository/npm/` فقط روی لپ‌تاپ محلی در دسترس بود. سرور production به این آدرس دسترسی نداشت.

**راه‌حل:**
- تغییر NPM_REGISTRY به `https://hub.megan.ir/npm/` در:
  - `docker/unified/Dockerfile.nextjs` (خط 2)
  - `docker/unified/Dockerfile.nestjs` (خط 3)
  - `docker/docker-bake.hcl` (variable default)
- تغییر base image از `192.168.1.72:5001/node:22-bookworm` به `node:22-bookworm`

**Commits:**
- `9f9b045` - fix(ci): change NPM registry from local to hub.megan.ir

### ✅ 2. Vendor Dependencies Missing
**مشکل:** `vendor/metronic/` در `.gitignore` بود و فایل‌های CSS آن در سرور وجود نداشت. Build با خطای `Can't resolve vendor/metronic/.../config.reui.css` fail می‌شد.

**تحلیل:** vendor/ فقط برای reference و الگوگرفتن هست، نه برای production. فایل‌های مورد نیاز باید در خود app کپی بشن.

**راه‌حل:**
1. کپی فایل‌های CSS از vendor به `apps/etebar/styles/metronic/`:
   - `config.reui.css`
   - `demo1.css`
   - `scrollable.css`

2. کپی کامل keenicons assets (fonts + styles):
   - `duotone/` (fonts: ttf, woff, svg + style.css)
   - `filled/` (fonts + style.css)
   - `outline/` (fonts + style.css)
   - `solid/` (fonts + style.css)

3. تصحیح import paths در `apps/etebar/app/globals.css`:
   ```css
   /* قبل */
   @import "../../../vendor/metronic/.../config.reui.css";
   
   /* بعد */
   @import "../styles/metronic/config.reui.css";
   ```

**Commits:**
- `7eaaf65` - fix(etebar): copy Metronic CSS files to app
- `44cd369` - fix(etebar): correct CSS import paths
- `af05637` - fix(etebar): copy complete keenicons assets

### ✅ 3. Docker Bake Cache Export Error
**مشکل:** `ERROR: Cache export is not supported for the docker driver`

**علت:** Docker driver پیش‌فرض از registry cache export/import پشتیبانی نمی‌کنه.

**راه‌حل:** حذف cache-from و cache-to از `docker-bake.hcl`

**Commits:**
- `2aff71a` - fix(ci): disable registry cache for docker driver compatibility

### ✅ 4. Dockerfile Issues
**مشکل اولیه:** Dockerfile.nextjs جدید با turbo prune ناسازگار بود.

**راه‌حل نهایی:** کپی Dockerfile های تست‌شده از `docker/prod/` به `docker/unified/`:
- `docker/prod/Dockerfile` → `docker/unified/Dockerfile.nextjs`
- `docker/prod/Dockerfile.api` → `docker/unified/Dockerfile.nestjs`

**Commits:**
- `fb32705` - feat(ci): copy working Dockerfiles to unified/

---

## معماری کلی

```
Developer → turbo build → docker bake → registry
                ↓
            git push
                ↓
        [اختیاری: CI/CD]
                ↓
Server → git pull → selective deploy → health check
```

---

## فایل‌های کلیدی

### 1. docker-bake.hcl
موقعیت: `docker/docker-bake.hcl`

ویژگی‌ها:
- Build موازی برای etebar, payroll, ai-print, ai-print-api
- Registry cache sharing
- Git SHA tagging

### 2. Dockerfiles

**موقعیت:**
- `docker/unified/Dockerfile.nextjs` - برای Next.js apps
- `docker/unified/Dockerfile.nestjs` - برای NestJS API

**⚠️ وضعیت:** هر دو Dockerfile مشکل build دارند. استفاده از نسخه قدیمی توصیه می‌شه.

**Dockerfile قدیمی (کاربردی):**
- `docker/prod/Dockerfile` - Next.js (تست‌شده)
- `docker/prod/Dockerfile.api` - NestJS (تست‌شده)

### 3. Scripts

**turbo-build.sh**
```bash
# Local build test
./scripts/deploy/turbo-build.sh etebar

# Build و push به registry
./scripts/deploy/turbo-build.sh etebar --push

# Build همه services
./scripts/deploy/turbo-build.sh all --push
```

**turbo-deploy.sh**
```bash
# Deploy etebar
./scripts/deploy/turbo-deploy.sh etebar

# Deploy با auto-detection (تشخیص از git diff)
./scripts/deploy/turbo-deploy.sh

# Deploy با commit range خاص
./scripts/deploy/turbo-deploy.sh HEAD~5..HEAD
```
```

**turbo-rollback.sh**
```bash
# Rollback به tag قبلی
./scripts/deploy/turbo-rollback.sh etebar abc123f
```

---

## مراحل بعدی (Session جدید)

### گزینه A: Fix Dockerfile.nextjs (پیشنهادی برای یادگیری)

**مشکل:** pnpm lockfile mismatch با COPY selective

**راه‌حل پیشنهادی:**
1. COPY تمام package.json ها به صورت explicit (مثل Dockerfile قدیمی)
2. یا استفاده از `--no-frozen-lockfile` موقت
3. Generate Prisma قبل از build

**زمان تخمینی:** 30-60 دقیقه

### گزینه B: استفاده از Dockerfile قدیمی (سریع)

**مراحل:**
1. کپی `docker/prod/Dockerfile` → `docker/unified/Dockerfile.nextjs`
2. کپی `docker/prod/Dockerfile.api` → `docker/unified/Dockerfile.nestjs`
3. تنظیم ARG ها برای سازگاری با bake
4. تست build

**زمان تخمینی:** 10-15 دقیقه

### گزینه C: نصب Buildx روی سرور

**مراحل:**
```bash
# SSH به سرور
ssh -p 2488 193.151.145.132

# نصب buildx
curl -sSL https://github.com/docker/buildx/releases/download/v0.18.0/buildx-v0.18.0.linux-amd64 \
  -o /tmp/docker-buildx
chmod +x /tmp/docker-buildx
sudo mv /tmp/docker-buildx /usr/libexec/docker/cli-plugins/docker-buildx

# تست
docker buildx version

# تست build
cd ~/projects/atlas-platform
./scripts/deploy/turbo-build.sh etebar
```

**زمان تخمینی:** 5 دقیقه

---

## توصیه برای Session بعدی

**مسیر پیشنهادی:**
1. نصب buildx روی سرور (گزینه C) - 5 دقیقه
2. استفاده از Dockerfile قدیمی (گزینه B) - 15 دقیقه
3. تست end-to-end build و deploy
4. اگر زمان داشتی، بعداً Dockerfile را optimize کن (گزینه A)

**چرا این ترتیب؟**
- buildx لازمه برای `docker bake` و registry cache
- Dockerfile قدیمی تست‌شده و مطمئن
- بعد از اینکه pipeline کار کرد، می‌تونی optimize کنی

---

## دستورات سریع

### Local Test
```bash
# Build بدون push
./scripts/deploy/turbo-build.sh etebar

# Build با push
./scripts/deploy/turbo-build.sh etebar --push
```

### Server Test
```bash
# SSH
ssh -p 2488 193.151.145.132

# Pull changes
cd ~/projects/atlas-platform && git pull

# Build
./scripts/deploy/turbo-build.sh etebar --push

# Deploy
./scripts/deploy/turbo-deploy.sh
```

---

## Debug Info

### Local Environment
- OS: Linux
- Docker: با buildx
- Build Status: lockfile mismatch

### Server Environment
- Host: 193.151.145.132:2488
- Docker: 26.1.4 (بدون buildx)
- Registry: registry.aatilis.ir/atlas
- Project Path: ~/projects/atlas-platform

### Git Status
- Last Commit: b011684 (wip: debugging Docker build)
- Branch: main
- Remote: ssh://dev.aatilis.ir:2222/atlas-programming/atlas-platform.git

---

## مقایسه Approaches

| روش | مزایا | معایب | زمان | وضعیت |
|-----|-------|-------|------|-------|
| turbo prune | Context کوچک (~200MB) | با Prisma کار نمی‌کنه | - | ❌ فیل |
| Selective COPY | Cache بهتر | lockfile mismatch | - | ❌ فیل |
| Full workspace | تست‌شده، کار می‌کنه | Context بزرگ (2GB) | سریع | ✅ توصیه |

---

## نکات مهم

1. **همیشه فایل‌های قدیمی را نگه دار** - `docker/prod/` حفظ شده
2. **Server نیاز به buildx داره** - قبل از تست نصب کن
3. **Registry cache نیاز به buildx داره** - بدون buildx cache کار نمی‌کنه
4. **Prisma client runtime generation** - باید full workspace context داشته باشی
5. **Git SHA tagging** - هر image با commit قابل trace است

---

## Session Recovery Commands

```bash
# بررسی وضعیت
ls docker/unified/
ls scripts/turbo-*.sh
grep "docker:build" turbo.json

# بررسی آخرین commit
git log --oneline -5

# بررسی buildx روی سرور
ssh -p 2488 193.151.145.132 "docker buildx version"

# مشاهده مشکلات build
tail -100 /tmp/server-build.log
```
