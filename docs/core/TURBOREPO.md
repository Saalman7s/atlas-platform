# Turborepo Integration Guide

## ✅ وضعیت: کامل شد - Turborepo و NestJS build کار می‌کنند

## خلاصه پیشرفت

### ✅ کارهای انجام شده:

1. **Turborepo نصب و پیکربندی شد:**
   - `pnpm add -D turbo -w` ✓
   - `turbo.json` ساخته شد ✓
   - `package.json` آپدیت شد: `"packageManager": "pnpm@10.33.0"` ✓
   - Root scripts به `turbo run build` تغییر کرد ✓

2. **TypeScript تنظیمات:**
   - `packages/tsconfig.base.json`: حذف `ignoreDeprecations: "6.0"` (با TS 5.9.3 سازگار نیست) ✓
   - `services/ai-print-api/tsconfig.json`: حذف `ignoreDeprecations: "6.0"` ✓
   - تمام پکیج‌های workspace دارای `composite: true` و `declarationMap: true` هستند ✓

3. **Package.json exports field:**
   - `@aipp/core` ✓
   - `@aipp/prompt-engine` ✓
   - `@aipp/ai-providers` ✓
   - `@aipp/image-pipeline` ✓
   - `@atlas/wp` ✓

4. **Docker تنظیمات:**
   - `docker/core/Dockerfile`: pnpm به `10.33.0` آپدیت شد ✓
   - `docker/prod/Dockerfile.api`: pnpm به `10.33.0` آپدیت شد ✓
   - `docker/prod/Dockerfile.api`: `turbo.json` به COPY اضافه شد ✓
   - `docker-compose.dev.yml`: `turbo.json` به volumes اضافه شد ✓
   - `docker-compose.dev.yml`: command به `pnpm turbo run build` تغییر کرد ✓
   - Build command path اصلاح شد: `node dist/main.js` (نه `dist/services/ai-print-api/src/main.js`) ✓

5. **Turborepo کار می‌کند:**
   - تمام workspace packages با Turbo build می‌شوند ✓
   - Cache hit عملکرد دارد: `>>> FULL TURBO` ✓
   - Dependency graph به درستی resolve می‌شود ✓

---

## ✅ مشکل NestJS Build حل شد

### علت مشکل:

`incremental: true` در `tsconfig.json` باعث می‌شد TypeScript از `tsconfig.tsbuildinfo` قدیمی استفاده کنه و فکر کنه همه چیز build شده. وقتی این فایل قدیمی بود، TypeScript هیچ فایلی emit نمی‌کرد.

### راه‌حل:

1. **حذف `incremental: true` از tsconfig.json**: این گزینه با monorepo و Turborepo مشکل داره
2. **اضافه کردن `clean` script**: `pnpm clean` حالا dist و tsbuildinfo را پاک می‌کنه
3. **`deleteOutDir: true` در nest-cli.json**: قبل از هر build، dist/ پاک می‌شه

### تغییرات نهایی:

**`services/ai-print-api/tsconfig.json`:**
- حذف `incremental: true` ✓

**`services/ai-print-api/package.json`:**
- اضافه `"clean": "rm -rf dist tsconfig.tsbuildinfo"` ✓

**`docker-compose.dev.yml`:**
- ساده‌سازی command: از `--filter=@aipp/core --filter=@atlas/wp ...` به `--filter=@atlas/ai-print-api` (Turborepo خودش dependencies را build می‌کنه) ✓
- اصلاح `$$disconnect()` به `$disconnect()` در seed script ✓

**`docker/prod/Dockerfile.api`:**
- ساده‌سازی build command: از manual filters به `--filter=@atlas/ai-print-api` ✓

### تست:

```bash
cd services/ai-print-api && pnpm clean && pnpm build
# ✅ dist/main.js ساخته می‌شود

pnpm turbo run build --filter=@atlas/ai-print-api
# ✅ همه dependencies build می‌شوند و cache کار می‌کند
```

---

## راه‌حل‌های پیشنهادی برای session بعدی

1. **بررسی include/exclude در tsconfig.json**: شاید TypeScript فایل‌ها را ignore می‌کند
2. **حذف کامل incremental و composite**: شاید tsbuildinfo مانع emit شود
3. ~~**استفاده از tsconfig.build.json جداگانه**: NestJS معمولاً از tsconfig.build.json استفاده می‌کند~~ (نیازی نبود)
4. ~~**بررسی nest-cli.json**: شاید compiler options دیگری نیاز باشد~~ (deleteOutDir کافی بود)
5. ~~**تست با tsc بدون nest CLI**: `npx tsc -p tsconfig.json --noEmit false`~~ (این کار کرد و مشکل را نشان داد)

---

## فایل‌های تغییر یافته

- `turbo.json` (ساخته شد)
- `package.json` (packageManager + scripts)
- `packages/tsconfig.base.json` (حذف ignoreDeprecations)
- `packages/ai-print/*/package.json` (اضافه exports field)
- `packages/core/wp/package.json` (اضافه exports field)
- `services/ai-print-api/tsconfig.json` (حذف references، تغییر module/moduleResolution)
- `services/ai-print-api/nest-cli.json` (اضافه webpack: false)
- `docker/core/Dockerfile` (pnpm@10.33.0)
- `docker/prod/Dockerfile.api` (pnpm@10.33.0 + turbo.json)
- `docker-compose.dev.yml` (turbo command + turbo.json mount + path fix)
- `services/ai-print-api/tsconfig.json` (حذف incremental)
- `services/ai-print-api/package.json` (اضافه clean script)
- `docker-compose.dev.yml` (ساده‌سازی command با Turborepo)
- `docker/prod/Dockerfile.api` (ساده‌سازی build command)
