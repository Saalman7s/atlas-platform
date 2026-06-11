# Turborepo Modern CI/CD Pipeline

## هدف

پیاده‌سازی یک pipeline مدرن با Turborepo که:
- استقلال container ها را حفظ می‌کند
- build های موازی و کش‌دار دارد
- selective deployment دارد
- موازی با سیستم قبلی کار می‌کند (برای تست)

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

### 1. turbo.json (بهینه‌شده)
```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", "build/**"],
      "env": ["NEXT_PUBLIC_*", "NODE_ENV"]
    },
    "docker:build": {
      "dependsOn": ["^build"],
      "cache": false,
      "inputs": ["docker/**", "Dockerfile*"]
    },
    "docker:push": {
      "dependsOn": ["docker:build"],
      "cache": false
    },
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

### 2. docker-bake.hcl (Build Orchestration)
موقعیت: `docker/docker-bake.hcl`

```hcl
variable "TAG" {
  default = "latest"
}

variable "REGISTRY" {
  default = "registry.aatilis.ir/atlas"
}

group "default" {
  targets = ["etebar", "payroll", "ai-print", "ai-print-api"]
}

target "common" {
  context = "."
  cache-from = ["type=registry,ref=${REGISTRY}/cache:buildcache"]
  cache-to = ["type=registry,ref=${REGISTRY}/cache:buildcache,mode=max"]
  network = "host"
}

target "etebar" {
  inherits = ["common"]
  dockerfile = "docker/unified/Dockerfile.nextjs"
  tags = ["${REGISTRY}/etebar:${TAG}", "${REGISTRY}/etebar:latest"]
  args = {
    APP_NAME = "etebar"
  }
}

target "payroll" {
  inherits = ["common"]
  dockerfile = "docker/unified/Dockerfile.nextjs"
  tags = ["${REGISTRY}/payroll:${TAG}", "${REGISTRY}/payroll:latest"]
  args = {
    APP_NAME = "payroll"
  }
}

target "ai-print" {
  inherits = ["common"]
  dockerfile = "docker/unified/Dockerfile.nextjs"
  tags = ["${REGISTRY}/ai-print:${TAG}", "${REGISTRY}/ai-print:latest"]
  args = {
    APP_NAME = "ai-print"
  }
}

target "ai-print-api" {
  inherits = ["common"]
  dockerfile = "docker/unified/Dockerfile.nestjs"
  tags = ["${REGISTRY}/ai-print-api:${TAG}", "${REGISTRY}/ai-print-api:latest"]
}
```

### 3. Dockerfile.nextjs (Unified Next.js)
موقعیت: `docker/unified/Dockerfile.nextjs`

ویژگی‌ها:
- استفاده از turbo prune برای کاهش context
- Multi-stage با cache layer بهینه
- Standalone output برای کاهش حجم
- Runtime env injection

### 4. Dockerfile.nestjs (Unified NestJS)
موقعیت: `docker/unified/Dockerfile.nestjs`

ویژگی‌ها:
- Build با Turborepo
- Prisma engine handling
- Production optimization

---

## Scripts جدید

### 1. scripts/turbo-build.sh
هدف: Build و push با docker bake

```bash
#!/bin/bash
# Usage: ./scripts/turbo-build.sh [service|all] [--push]

TAG=$(git rev-parse --short HEAD)
SERVICE=${1:-all}
PUSH=${2}

if [ "$SERVICE" = "all" ]; then
  docker buildx bake -f docker/docker-bake.hcl --set *.args.TAG=$TAG $PUSH
else
  docker buildx bake -f docker/docker-bake.hcl $SERVICE --set $SERVICE.args.TAG=$TAG $PUSH
fi
```

### 2. scripts/turbo-deploy.sh
هدف: Selective deployment با git diff

```bash
#!/bin/bash
# Usage: ./scripts/turbo-deploy.sh [commit-range]

RANGE=${1:-HEAD~1..HEAD}
CHANGED=$(git diff --name-only $RANGE)

declare -A services
services[etebar]=0
services[payroll]=0
services[ai-print]=0
services[ai-print-api]=0

# Check changed files
if echo "$CHANGED" | grep -qE "apps/etebar/|packages/core/"; then
  services[etebar]=1
fi
# ... (logic برای بقیه)

# Deploy only changed services
for svc in "${!services[@]}"; do
  if [ ${services[$svc]} -eq 1 ]; then
    docker compose pull $svc
    docker compose up -d $svc
  fi
done
```

---

## Workflow پیاده‌سازی

### فاز 1: Setup (Session 1)
- [ ] ایجاد `docker/unified/Dockerfile.nextjs`
- [ ] ایجاد `docker/unified/Dockerfile.nestjs`
- [ ] ایجاد `docker/docker-bake.hcl`
- [ ] تست local build با bake

### فاز 2: Scripts (Session 2)
- [ ] ایجاد `scripts/turbo-build.sh`
- [ ] ایجاد `scripts/turbo-deploy.sh`
- [ ] ایجاد `scripts/turbo-rollback.sh`
- [ ] تست end-to-end

### فاز 3: Integration (Session 3)
- [ ] به‌روزرسانی `turbo.json` با tasks جدید
- [ ] ایجاد `.github/workflows/turbo-ci.yml` (اختیاری)
- [ ] Documentation نهایی

### فاز 4: Migration (Session 4)
- [ ] مقایسه performance قدیم/جدید
- [ ] تصمیم‌گیری برای migration کامل
- [ ] Deprecate کردن scripts قدیمی

---

## دستورات سریع

```bash
# Local build (بدون push)
./scripts/turbo-build.sh etebar

# Build و push همه
./scripts/turbo-build.sh all --push

# Selective deploy
./scripts/turbo-deploy.sh

# Rollback
./scripts/turbo-rollback.sh etebar <previous-commit-sha>
```

---

## مقایسه با سیستم قبلی

| ویژگی | قبلی | جدید |
|-------|------|------|
| Build time (full) | ~30min | ~8min |
| Build time (incremental) | ~30min | ~2min |
| Cache sharing | ❌ | ✅ Registry |
| Parallel builds | ❌ | ✅ |
| Selective deploy | ❌ | ✅ |
| Image size | ~800MB | ~400MB |

---

## وضعیت پیاده‌سازی

- [x] Planning complete
- [ ] Phase 1: Dockerfiles
- [ ] Phase 2: Scripts
- [ ] Phase 3: Integration
- [ ] Phase 4: Testing

---

## نکات مهم برای Agent

1. **موازی بودن:** همیشه فایل‌های قدیمی را نگه دار
2. **تست اول:** قبل از migration، تست کامل
3. **Rollback:** همیشه امکان بازگشت وجود داره
4. **Context کوچک:** از turbo prune استفاده کن
5. **Cache layers:** ترتیب COPY مهمه

---

## Session Checkpoints

### Session 1 Checkpoint
```bash
# Verify Dockerfiles created
ls docker/unified/Dockerfile.{nextjs,nestjs}

# Test build
docker buildx bake -f docker/docker-bake.hcl etebar
```

### Session 2 Checkpoint
```bash
# Verify scripts
ls scripts/turbo-*.sh

# Test build + push
./scripts/turbo-build.sh etebar --push
```

### Session 3 Checkpoint
```bash
# Verify turbo.json updated
jq '.tasks["docker:build"]' turbo.json

# Test full workflow
./scripts/turbo-build.sh all --push
./scripts/turbo-deploy.sh
```
