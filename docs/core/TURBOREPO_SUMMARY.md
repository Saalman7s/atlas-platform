# Turborepo Modern Pipeline - خلاصه اجرایی

## وضعیت: در حال پیاده‌سازی

این سند خلاصه‌ای از `TURBOREPO_V2.md` است برای استفاده سریع Agent.

---

## هدف کلی

پیاده‌سازی CI/CD مدرن با:
- Docker Bake برای build موازی
- Turbo prune برای کاهش context
- Selective deployment با git diff
- Registry cache sharing
- موازی با سیستم قبلی (تست)

---

## فایل‌های کلیدی

### ساختار جدید
```
docker/
├── unified/
│   ├── Dockerfile.nextjs    # Next.js apps (etebar, payroll, ai-print)
│   └── Dockerfile.nestjs     # NestJS API (ai-print-api)
└── docker-bake.hcl           # Build orchestration

scripts/
├── turbo-build.sh            # Build & push با bake
├── turbo-deploy.sh           # Selective deploy
└── turbo-rollback.sh         # Rollback helper
```

### ساختار قدیمی (حفظ می‌شود)
```
docker/prod/
├── Dockerfile                # قدیمی - Next.js
└── Dockerfile.api            # قدیمی - NestJS

scripts/
├── build-and-push.sh         # قدیمی
└── deploy.sh                 # قدیمی
```

---

## Dockerfiles جدید - ویژگی‌های کلیدی

### Dockerfile.nextjs
```dockerfile
# Stage 1: turbo prune
FROM node:22-bookworm AS pruner
RUN npm i -g pnpm@10 turbo
COPY . .
ARG APP_NAME
RUN turbo prune --scope=@atlas/${APP_NAME} --docker

# Stage 2: deps (کش می‌شود)
FROM node:22-bookworm AS deps
COPY --from=pruner /app/out/json/ .
RUN pnpm install --frozen-lockfile

# Stage 3: builder
COPY --from=pruner /app/out/full/ .
RUN pnpm turbo build --filter=@atlas/${APP_NAME}

# Stage 4: runner (standalone)
FROM node:22-slim
COPY --from=builder /app/apps/${APP_NAME}/.next/standalone ./
CMD ["node", "server.js"]
```

**مزایا:**
- Context از 2GB به 200MB
- Cache hit برای deps
- Image از 800MB به 400MB
- Build time 60% کمتر

### Dockerfile.nestjs
```dockerfile
# مشابه Dockerfile.api قدیمی ولی با turbo prune
```

---

## docker-bake.hcl - Build Orchestration

```hcl
# Build موازی همه services
group "default" {
  targets = ["etebar", "payroll", "ai-print", "ai-print-api"]
}

# Registry cache مشترک
target "common" {
  cache-from = ["type=registry,ref=registry.aatilis.ir/atlas/cache:buildcache"]
  cache-to = ["type=registry,ref=registry.aatilis.ir/atlas/cache:buildcache,mode=max"]
}
```

**مزایا:**
- Build های موازی (4x سریع‌تر)
- Cache sharing بین تیم
- یک کامند برای همه

---

## Scripts - دستورات اصلی

### turbo-build.sh
```bash
# Build یک service
./scripts/turbo-build.sh etebar

# Build و push همه
./scripts/turbo-build.sh all --push

# Build با tag خاص
TAG=v1.2.3 ./scripts/turbo-build.sh all --push
```

### turbo-deploy.sh
```bash
# Deploy فقط تغییرات
./scripts/turbo-deploy.sh

# Deploy با commit range خاص
./scripts/turbo-deploy.sh HEAD~5..HEAD
```

**Logic:**
- git diff برای یافتن فایل‌های تغییر یافته
- اگر `apps/etebar/` تغییر کرده → deploy etebar
- اگر `packages/core/` تغییر کرده → deploy همه
- اگر فقط `apps/ai-print/` → فقط ai-print

---

## Workflow پیاده‌سازی

### ✅ Phase 0: Planning (تمام شد)
- [x] طراحی معماری
- [x] نوشتن TURBOREPO_V2.md
- [x] نوشتن TURBOREPO_SUMMARY.md

### 🔄 Phase 1: Dockerfiles
```bash
# ایجاد دایرکتوری
mkdir -p docker/unified

# ایجاد Dockerfile.nextjs
# - Base از docker/prod/Dockerfile
# - اضافه turbo prune
# - اضافه standalone output

# ایجاد Dockerfile.nestjs
# - Base از docker/prod/Dockerfile.api
# - اضافه turbo prune
# - سادهسازی

# ایجاد docker-bake.hcl
# - تعریف targets
# - تنظیم cache

# تست
docker buildx bake -f docker/docker-bake.hcl etebar
```

### 🔄 Phase 2: Scripts
```bash
# ایجاد turbo-build.sh
# - Wrapper برای docker bake
# - Git SHA tagging
# - Push logic

# ایجاد turbo-deploy.sh
# - Git diff detection
# - Selective compose pull/up
# - Health check

# ایجاد turbo-rollback.sh
# - Tag lookup
# - Compose down/up
# - Verification

# تست
./scripts/turbo-build.sh etebar
./scripts/turbo-deploy.sh
```

### 🔄 Phase 3: Integration
```bash
# به‌روزرسانی turbo.json
# - اضافه docker:build task
# - اضافه docker:push task

# Documentation
# - به‌روزرسانی README
# - به‌روزرسانی AGENTS.md

# تست end-to-end
./scripts/turbo-build.sh all --push
# (روی سرور)
./scripts/turbo-deploy.sh
```

---

## مقایسه سریع

| | قبلی | جدید |
|---|---|---|
| **Build time** | 30 دقیقه | 8 دقیقه (اول) / 2 دقیقه (cache) |
| **Context** | 2GB | 200MB |
| **Image size** | 800MB | 400MB |
| **Parallel** | ❌ | ✅ |
| **Cache** | ❌ | ✅ Registry |
| **Selective deploy** | ❌ | ✅ |

---

## دستورات تست سریع

```bash
# Checkpoint 1: Dockerfiles
ls docker/unified/Dockerfile.{nextjs,nestjs}
docker buildx bake -f docker/docker-bake.hcl etebar --progress=plain

# Checkpoint 2: Scripts
ls scripts/turbo-*.sh
./scripts/turbo-build.sh etebar

# Checkpoint 3: End-to-end
./scripts/turbo-build.sh all --push
# (روی سرور) ./scripts/turbo-deploy.sh
```

---

## نکات مهم

1. **همیشه قدیمی را نگه دار** - فایل‌های prod/Dockerfile باقی می‌مانند
2. **تست قبل از migrate** - دو سیستم موازی کار می‌کنند
3. **Context matters** - ترتیب COPY در Dockerfile مهم است
4. **Git SHA tagging** - هر image با commit قابل ردیابی
5. **Health check** - بعد از deploy همیشه چک کن

---

## Session Recovery

اگر session قطع شد، بررسی کن:

```bash
# Phase 1 تمام شده؟
test -f docker/unified/Dockerfile.nextjs && echo "Phase 1 done"

# Phase 2 تمام شده؟
test -f scripts/turbo-build.sh && echo "Phase 2 done"

# Phase 3 تمام شده؟
grep -q "docker:build" turbo.json && echo "Phase 3 done"
```

جای خالی را از TURBOREPO_V2.md بخوان و ادامه بده.
