# Turborepo Modern Pipeline - Session Recovery Guide

## وضعیت کلی: Phase 1 Complete, Phase 2 Blocked

### ✅ موفق
- Documentation کامل
- Docker Bake config
- Scripts نوشته شده
- Committed & pushed

### ❌ مسدود
- **Dockerfile.nextjs:** Prisma + turbo prune ناسازگار
- **Server:** buildx نصب نیست

---

## شروع سریع Session جدید

### مرحله 1: نصب buildx روی سرور (5 دقیقه)

```bash
ssh -p 2488 193.151.145.132

# نصب
curl -sSL https://github.com/docker/buildx/releases/download/v0.18.0/buildx-v0.18.0.linux-amd64 -o /tmp/docker-buildx
chmod +x /tmp/docker-buildx
sudo mv /tmp/docker-buildx /usr/libexec/docker/cli-plugins/docker-buildx

# تست
docker buildx version
```

### مرحله 2: استفاده از Dockerfile قدیمی (10 دقیقه)

```bash
cd ~/projects/atlas-platform

# کپی Dockerfile های تست‌شده
cp docker/prod/Dockerfile docker/unified/Dockerfile.nextjs.old
cp docker/prod/Dockerfile.api docker/unified/Dockerfile.nestjs.old

# ویرایش برای سازگاری با bake (اختیاری)
# یا مستقیم از prod/ استفاده کن
```

### مرحله 3: تست Build (15 دقیقه)

```bash
# Local
./scripts/turbo-build.sh etebar

# یا direct docker build
docker build -f docker/prod/Dockerfile \
  --build-arg APP_NAME=etebar \
  -t registry.aatilis.ir/atlas/etebar:test \
  .
```

---

## مشکلات و راه‌حل‌ها

### مشکل 1: Prisma + Turbo Prune
**علت:** `turbo prune` فقط dependencies production را می‌آورد، اما `@prisma/etebar-client` runtime generate می‌شه.

**راه‌حل موقت:** استفاده از full workspace context (مثل Dockerfile قدیمی)

**راه‌حل دائمی (آینده):**
- Pre-generate Prisma client قبل از prune
- یا custom prune script که Prisma client را شامل شود

### مشکل 2: Server بدون buildx
**راه‌حل:** نصب buildx plugin (مرحله 1 بالا)

### مشکل 3: lockfile mismatch
**علت:** COPY selective package.json بدون دایرکتوری‌های کامل

**راه‌حل:** COPY کامل workspace source (مثل Dockerfile قدیمی)

---

## فایل‌های کلیدی

```
docker/
├── docker-bake.hcl           # ✅ آماده
├── unified/
│   ├── Dockerfile.nextjs     # ❌ نیاز به fix
│   └── Dockerfile.nestjs     # ❌ نیاز به fix
└── prod/
    ├── Dockerfile            # ✅ کار می‌کنه (Next.js)
    └── Dockerfile.api        # ✅ کار می‌کنه (NestJS)

scripts/
├── turbo-build.sh            # ✅ آماده
├── turbo-deploy.sh           # ✅ آماده
└── turbo-rollback.sh         # ✅ آماده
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
# b011684 wip(ci): debugging Docker build
# 96a066e feat(ci): add Turborepo modern CI/CD pipeline
```

### Build Commands
```bash
# Bake (نیاز به buildx)
./scripts/turbo-build.sh etebar

# Direct build (fallback)
docker build -f docker/prod/Dockerfile \
  --build-arg APP_NAME=etebar \
  --network=host \
  -t registry.aatilis.ir/atlas/etebar:latest \
  .
```

---

## Plan پیشنهادی

### گزینه A: سریع (30 دقیقه)
1. نصب buildx روی سرور
2. استفاده از `docker/prod/Dockerfile` مستقیم
3. تست build + push
4. تست deploy

### گزینه B: بهینه (60 دقیقه)
1. Fix Dockerfile.nextjs با COPY explicit
2. تست local
3. نصب buildx
4. تست server
5. Deploy

### گزینه C: Hybrid (45 دقیقه)
1. نصب buildx
2. کپی Dockerfile قدیمی به unified/
3. Update docker-bake.hcl برای استفاده از unified/
4. تست و deploy

**توصیه:** گزینه C - ترکیب سرعت و سازگاری با معماری جدید

---

## Checkpoints

### Pre-Session Check
```bash
# فایل‌ها موجود؟
ls docker/unified/Dockerfile.nextjs
ls docker/docker-bake.hcl
ls scripts/turbo-*.sh

# Git sync؟
git status
git log --oneline -1
```

### Post-Build Check
```bash
# Image ساخته شد؟
docker images | grep etebar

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

## نکات Session بعدی

1. **شروع با buildx install** - بدون این هیچ چیز کار نمی‌کنه
2. **از Dockerfile قدیمی استفاده کن** - زمان debug صرفه‌جویی می‌شه
3. **بعد optimize کن** - اول کار کنه، بعد سریع کنه
4. **Registry cache فعال کن** - بعد از اولین build موفق
5. **Document کن** - هر مشکل جدید را در TURBOREPO_V2.md بنویس
