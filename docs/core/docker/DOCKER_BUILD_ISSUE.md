# Docker Production Build Issue - Workspace Packages Resolution

> **✅ حل شد (بعد از این لاگ).** `docker/prod/Dockerfile.api` الان از `pnpm --filter=@atlas/ai-print-api deploy --prod /out` استفاده می‌کند (راه‌حل ۱ که در پایین این سند پیشنهاد شده بود) و build موفق است. این فایل فقط به عنوان لاگ تاریخیِ روند عیب‌یابی نگه داشته شده — برای مسائل مشابه در Dockerfile اصلی (Next.js apps)، به [`DOCKER_BUILD_CHECKLIST.md`](./DOCKER_BUILD_CHECKLIST.md) مراجعه کنید که به‌روز نگه داشته می‌شود.

## وضعیت فعلی (تاریخی)

**مشکل اصلی:** Production Docker build برای `ai-print-api` با خطای TypeScript مواجه می‌شود:
```
error TS2307: Cannot find module '@aipp/core' or its corresponding type declarations.
```

## علت مشکل

در pnpm workspace، packages به صورت **symlink** در `node_modules` قرار می‌گیرند:
```
node_modules/@aipp/core -> ../../packages/ai-print/core
```

این symlinks در Docker build کار نمی‌کنند چون:
1. وقتی `COPY --from=deps /app/node_modules ./node_modules` اجرا می‌شود، فقط symlink کپی می‌شود نه محتوای واقعی
2. TypeScript نمی‌تواند workspace packages را resolve کند
3. حتی با `node-linker=hoisted` در `.npmrc`، مشکل حل نمی‌شود

## راه‌حل‌های امتحان شده (ناموفق)

### 1. استفاده از `node-linker=hoisted`
```bash
# در .npmrc و docker/.npmrc
node-linker=hoisted
```
❌ کار نکرد - symlinks همچنان باقی ماندند

### 2. Manual copy workspace packages به node_modules
```dockerfile
RUN rm -rf node_modules/@aipp node_modules/@atlas/wp && \
    mkdir -p node_modules/@aipp node_modules/@atlas && \
    cp -r packages/ai-print/core node_modules/@aipp/ && \
    cp -r packages/ai-print/prompt-engine node_modules/@aipp/ && \
    ...
```
❌ کار نکرد - TypeScript هنوز نمی‌تواند پیداشان کند

### 3. ایجاد symlink به root node_modules در هر package
```dockerfile
RUN for pkg in packages/ai-print/core ...; do \
      ln -sf /app/node_modules $pkg/node_modules; \
    done
```
❌ کار نکرد - همچنان خطای module resolution

### 4. Build و کپی dist به node_modules
```dockerfile
RUN cd /app/packages/core/wp && pnpm build && \
    cp -r dist /app/node_modules/@atlas/wp/ && \
    cp package.json /app/node_modules/@atlas/wp/
```
❌ کار نکرد - TypeScript می‌گوید `.d.ts` پیدا نمی‌شود

### 5. کپی کامل package بعد از build
```dockerfile
RUN cd /app/packages/core/wp && pnpm build && \
    rm -rf /app/node_modules/@atlas/wp && \
    cp -r . /app/node_modules/@atlas/wp/
```
❌ کار نکرد - همچنان خطای module resolution

### 6. Build تمام packages به ترتیب
```dockerfile
RUN cd /app/packages/core/wp && pnpm build && \
    cd /app/packages/ai-print/core && pnpm build && \
    cd /app/packages/ai-print/prompt-engine && pnpm build && \
    ...
```
❌ کار نکرد - `@aipp/prompt-engine` نمی‌تواند `@aipp/core` را پیدا کند حتی بعد از build

### 7. استفاده از Turborepo
```dockerfile
RUN pnpm turbo run build --filter=@atlas/ai-print-api
```
❌ کار نکرد - همان مشکل workspace resolution

### 8. استفاده از pnpm recursive
```dockerfile
RUN pnpm --recursive --filter=@atlas/ai-print-api... build
```
❌ کار نکرد - همان مشکل

## تحلیل ریشه مشکل

مشکل اساسی این است که:
1. `@aipp/core` build می‌شود و `dist/` ساخته می‌شود
2. ولی وقتی `@aipp/prompt-engine` build می‌شود، TypeScript به `node_modules/@aipp/core` نگاه می‌کند
3. `node_modules/@aipp/core` یا symlink است (که کار نمی‌کند) یا directory کپی شده که `dist/` ندارد
4. حتی اگر `dist/` را کپی کنیم، TypeScript نمی‌تواند `.d.ts` files را پیدا کند

## راه‌حل‌های پیشنهادی برای Session بعدی

### راه‌حل 1: استفاده از pnpm deploy (توصیه می‌شود)
```dockerfile
# بعد از COPY . .
RUN pnpm deploy --filter=@atlas/ai-print-api --prod /tmp/deploy
# سپس از /tmp/deploy استفاده کنید
```

### راه‌حل 2: Build در یک stage جداگانه با pnpm workspace intact
```dockerfile
# Stage: builder
FROM node:22 AS builder
WORKDIR /app
COPY . .
RUN pnpm install
RUN pnpm --filter=@atlas/ai-print-api... build

# Stage: runner  
FROM node:22 AS runner
COPY --from=builder /app/services/ai-print-api/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
# ...
```

### راه‌حل 3: استفاده از Next.js standalone pattern
مشابه آنچه در `docker/prod/Dockerfile` برای Next.js apps استفاده می‌شود:
- Next.js از `output: 'standalone'` استفاده می‌کند که تمام dependencies را bundle می‌کند
- برای NestJS می‌توان از webpack یا esbuild استفاده کرد

### راه‌حل 4: تغییر ساختار monorepo
- حذف workspace dependencies و استفاده از npm packages منتشر شده
- یا استفاده از git submodules

## فایل‌های تغییر یافته

- `docker/prod/Dockerfile.api` - چندین بار تغییر کرد
- `.npmrc` - اضافه شد `node-linker=hoisted`
- `docker/.npmrc` - اضافه شد `node-linker=hoisted`
- `docker/prod/Dockerfile` - تغییر base image به `192.168.1.72:5001/node:22-bookworm`
- `docker/core/Dockerfile` - تغییر base image
- `/etc/docker/daemon.json` - اضافه شد `192.168.1.72:5001` به insecure-registries

## محیط Dev

✅ محیط dev کامل کار می‌کند:
- `docker-compose.dev.yml` با `atlas-core:dev` image
- Turborepo در dev environment کار می‌کند
- `pnpm turbo run build --filter=@atlas/ai-print-api` موفق است

## کامیت‌ها

آخرین کامیت:
```
feat(ci): integrate Turborepo for monorepo builds
- Add Turborepo (v2.9.14) for efficient workspace builds
- Update TypeScript to 5.9.3
- Dev environment works correctly
- Prod Dockerfile.api: WIP - workspace package resolution
```

## دستور بعدی

در session بعدی، راه‌حل 1 (pnpm deploy) یا راه‌حل 2 (build در stage جداگانه) را امتحان کنید.
