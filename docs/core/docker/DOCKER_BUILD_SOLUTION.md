# Docker Production Build - Final Solution Attempt

> **✅ حل شد (بعد از این لاگ).** `docker/prod/Dockerfile.api` الان از `pnpm deploy --prod` استفاده می‌کند و build موفق است — نه esbuild bundling. این فایل فقط لاگ تاریخیِ روند عیب‌یابی است؛ برای Next.js apps (Dockerfile اصلی)، به [`DOCKER_BUILD_CHECKLIST.md`](./DOCKER_BUILD_CHECKLIST.md) مراجعه کنید.

## مشکل اصلی (تاریخی)

Production Docker build برای `ai-print-api` با خطای TypeScript مواجه می‌شود:
```
error TS2307: Cannot find module '@aipp/core' or its corresponding type declarations.
```

## ریشه مشکل

1. **TypeScript Project References**: workspace packages از TypeScript project references استفاده می‌کنند
2. **pnpm Workspace Symlinks**: در `node_modules/@aipp/core` یک symlink به `packages/ai-print/core` وجود دارد
3. **Docker Layer Caching**: symlinks در Docker layers به درستی کپی نمی‌شوند
4. **Build Order**: حتی با build کردن `@aipp/core` اول، `@aipp/prompt-engine` نمی‌تواند آن را پیدا کند

## راه‌حل‌های امتحان شده (همه ناموفق)

### 1. node-linker=hoisted ❌
```dockerfile
RUN echo "node-linker=hoisted" >> .npmrc
```
- Symlinks همچنان باقی ماندند

### 2. Manual copy workspace packages ❌
```dockerfile
RUN cp -r packages/ai-print/core node_modules/@aipp/core
```
- TypeScript هنوز نمی‌تواند `.d.ts` files را پیدا کند

### 3. Sequential build با copy ❌
```dockerfile
RUN cd packages/ai-print/core && pnpm build && cp -r . /app/node_modules/@aipp/core
```
- TypeScript project references به source path نگاه می‌کند نه node_modules

### 4. Turborepo با copy بعد از build ❌
```dockerfile
RUN pnpm turbo run build --filter=@atlas/ai-print-api...
RUN cp -r packages/ai-print/core node_modules/@aipp/core
```
- Copy بعد از build دیر است - build قبلاً fail شده

### 5. pnpm deploy ❌
```dockerfile
RUN pnpm deploy --filter=@atlas/ai-print-api --prod /tmp/deploy
```
- pnpm v10 نیاز به `--legacy` flag دارد
- با `--legacy` از registry.npmjs.org می‌خواند نه nexus

### 6. Webpack bundling ❌
```dockerfile
RUN node -e "cfg.compilerOptions.webpack=true"
```
- هنوز نیاز به build کردن workspace packages دارد که همان مشکل را دارد

### 7. Build در flat structure ❌
```dockerfile
RUN pnpm deploy --legacy /tmp/deploy
WORKDIR /tmp/deploy
RUN pnpm turbo run build
```
- `pnpm deploy --legacy` از npm public registry می‌خواند

### 8. Lockfile regeneration ✅ (بخشی حل شد)
```bash
rm -f pnpm-lock.yaml && pnpm install
```
- Lockfile از nexus registry استفاده می‌کند
- ولی مشکل اصلی workspace resolution حل نشد

## تحلیل عمیق

مشکل اساسی این است که:

1. `packages/ai-print/prompt-engine/tsconfig.json` دارای `"references": [{"path": "../core"}]` است
2. TypeScript به `../core/tsconfig.json` نگاه می‌کند نه `node_modules/@aipp/core`
3. حتی اگر `@aipp/core` build شود و `dist/` بسازد، TypeScript نمی‌تواند آن را resolve کند
4. Turborepo warning می‌دهد: `no output files found for task @aipp/core#build`

## راه‌حل‌های پیشنهادی (هنوز امتحان نشده)

### راه‌حل 1: حذف TypeScript Project References
```bash
# Remove references from all tsconfig.json files
find packages -name "tsconfig.json" -exec sed -i '/"references":/,/]/d' {} \;
```

**مزایا:**
- TypeScript به node_modules نگاه می‌کند
- Symlinks مشکلی ایجاد نمی‌کنند

**معایب:**
- تغییر در source code
- ممکن است type checking را ضعیف کند

### راه‌حل 2: esbuild/webpack Bundle
```bash
# Bundle everything into a single file
pnpm add -D esbuild
esbuild services/ai-print-api/src/main.ts --bundle --platform=node --outfile=dist/main.js
```

**مزایا:**
- تمام dependencies bundle می‌شوند
- نیازی به workspace resolution نیست

**معایب:**
- Prisma client نمی‌تواند bundle شود
- Dynamic imports ممکن است کار نکنند

### راه‌حل 3: Multi-stage Build با Source Copy
```dockerfile
# Build stage: keep workspace structure intact
COPY . .
RUN pnpm turbo run build

# Deploy stage: manually flatten
RUN mkdir -p /deploy/node_modules/@aipp
RUN cp -r packages/ai-print/core /deploy/node_modules/@aipp/core
RUN cp -r services/ai-print-api/dist /deploy/dist
```

### راه‌حل 4: استفاده از pnpm v9
```dockerfile
RUN npm install -g pnpm@9.12.3
```
- pnpm v9 `deploy` command متفاوتی دارد

### راه‌حل 5: Nx به جای Turborepo
```bash
pnpm add -D nx
nx build ai-print-api
```
- Nx ممکن است workspace resolution بهتری داشته باشد

## توصیه نهایی

**بهترین راه‌حل: حذف TypeScript Project References + Manual Copy**

1. Remove `references` از تمام `tsconfig.json` files
2. Build با Turborepo
3. Copy workspace packages به node_modules
4. این راه‌حل قبلاً امتحان شده ولی با project references کار نکرد

## وضعیت فعلی

- ✅ Registry issue حل شد (lockfile regenerated)
- ✅ Dev environment کامل کار می‌کند
- ❌ Production Docker build هنوز fail می‌شود
- ❌ 8+ راه‌حل امتحان شده، همه ناموفق

## Session بعدی

راه‌حل 1 را امتحان کن: حذف TypeScript project references و rebuild.

## Update: حذف TypeScript Project References هم کار نکرد ❌

با حذف `references` از `tsconfig.json` files، همچنان خطای زیر رخ می‌دهد:
```
error TS2307: Cannot find module '@aipp/core' or its corresponding type declarations.
```

این یعنی مشکل از TypeScript project references نیست، بلکه از **pnpm workspace symlink resolution** است.

## تحلیل نهایی

مشکل اصلی:
1. `node_modules/@aipp/core` یک **symlink** به `../../packages/ai-print/core` است
2. وقتی `@aipp/core` build می‌شود، `dist/` در `packages/ai-print/core/dist/` ساخته می‌شود
3. ولی `node_modules/@aipp/core` فقط یک symlink است و TypeScript نمی‌تواند از طریق آن به `dist/` دسترسی پیدا کند
4. Turborepo warning می‌دهد: `no output files found for task @aipp/core#build`

## راه‌حل نهایی پیشنهادی

**استفاده از esbuild برای bundle کردن کامل:**

```dockerfile
# Install esbuild
RUN pnpm add -D esbuild

# Bundle the entire application
RUN cd services/ai-print-api && \
    npx esbuild src/main.ts \
      --bundle \
      --platform=node \
      --target=node22 \
      --outfile=dist/main.js \
      --external:@prisma/client \
      --external:@prisma/ai-print-client \
      --external:sharp \
      --external:minio
```

این راه‌حل تمام workspace dependencies را bundle می‌کند و نیازی به symlink resolution نیست.

## وضعیت نهایی

- ✅ Registry issue حل شد
- ✅ Lockfile regenerated
- ✅ Dev environment کار می‌کند
- ✅ Turborepo در dev کار می‌کند
- ❌ Production Docker build با 9+ راه‌حل مختلف همچنان fail می‌شود
- ❌ مشکل اساسی: pnpm workspace symlinks در Docker کار نمی‌کنند

## توصیه برای Session بعدی

1. **esbuild bundling** را امتحان کن (راه‌حل پیشنهادی بالا)
2. یا از **pnpm v9** استفاده کن که `deploy` command متفاوتی دارد
3. یا **monorepo structure** را تغییر بده و از workspace dependencies استفاده نکن

---

**تاریخ:** 2026-05-20
**Session Duration:** ~3 ساعت
**راه‌حل‌های امتحان شده:** 9
**وضعیت:** مشکل حل نشده - نیاز به رویکرد متفاوت
