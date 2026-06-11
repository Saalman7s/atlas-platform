# Turborepo Modern CI/CD Pipeline

## وضعیت فعلی: Phase 1 کامل، Phase 2 در حال تست

### ✅ کارهای انجام شده

- [x] Planning و طراحی معماری
- [x] ایجاد `docker/unified/Dockerfile.nextjs`
- [x] ایجاد `docker/unified/Dockerfile.nestjs`
- [x] ایجاد `docker/docker-bake.hcl`
- [x] ایجاد `scripts/turbo-build.sh`
- [x] ایجاد `scripts/turbo-deploy.sh`
- [x] ایجاد `scripts/turbo-rollback.sh`
- [x] به‌روزرسانی `turbo.json` با tasks جدید
- [x] Commit و push به repository

### ❌ مشکلات باقی‌مانده

#### 1. Docker Build Context Issue
**مشکل:** `turbo prune` با Prisma سازگار نیست چون Prisma client در runtime generate می‌شه و در prune output نیست.

**تست‌های انجام‌شده:**
- ✗ turbo prune + Prisma generate → `Role` export نشد
- ✗ COPY selective package.json → pnpm lockfile mismatch
- ✗ Full workspace context → lockfile mismatch (به دلیل COPY partial)

**راه‌حل موقت:**
از Dockerfile قدیمی (`docker/prod/Dockerfile`) استفاده کن که تست‌شده و کار می‌کنه.

#### 2. Server Buildx Missing
**مشکل:** سرور production `docker buildx` نداره (Docker 26.1.4 بدون buildx plugin)

**راه‌حل:**
```bash
# روی سرور (193.151.145.132:2488)
curl -sSL https://github.com/docker/buildx/releases/download/v0.18.0/buildx-v0.18.0.linux-amd64 -o /tmp/docker-buildx
chmod +x /tmp/docker-buildx
sudo mv /tmp/docker-buildx /usr/libexec/docker/cli-plugins/docker-buildx
docker buildx version
```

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
./scripts/turbo-build.sh etebar

# Build و push به registry
./scripts/turbo-build.sh etebar --push

# Build همه services
./scripts/turbo-build.sh all --push
```

**turbo-deploy.sh**
```bash
# Deploy با selective detection
./scripts/turbo-deploy.sh

# Deploy با commit range خاص
./scripts/turbo-deploy.sh HEAD~5..HEAD
```

**turbo-rollback.sh**
```bash
# Rollback به tag قبلی
./scripts/turbo-rollback.sh etebar abc123f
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
./scripts/turbo-build.sh etebar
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
./scripts/turbo-build.sh etebar

# Build با push
./scripts/turbo-build.sh etebar --push
```

### Server Test
```bash
# SSH
ssh -p 2488 193.151.145.132

# Pull changes
cd ~/projects/atlas-platform && git pull

# Build
./scripts/turbo-build.sh etebar --push

# Deploy
./scripts/turbo-deploy.sh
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
