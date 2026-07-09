# Docker Build Checklist

این مستند راهنمای کامل برای اضافه کردن package های جدید به monorepo و اطمینان از build موفق Docker است.

## مشکلات رایج و راه‌حل‌ها

### 1. اضافه کردن Workspace Package جدید

هنگامی که یک package جدید در `packages/` اضافه می‌کنید، باید در **سه جا** تغییرات لازم را اعمال کنید:

#### الف) Dockerfile (`docker/prod/Dockerfile`)

Package جدید را به لیست COPY ها اضافه کنید:

```dockerfile
# در deps stage
COPY packages/core/NEW_PACKAGE/package.json packages/core/NEW_PACKAGE/
```

**مثال:**
```dockerfile
COPY packages/core/s3/package.json packages/core/s3/
COPY packages/core/excel-import/package.json packages/core/excel-import/
```

#### ب) Next.js Config (`apps/APP_NAME/next.config.ts`)

Package را به `transpilePackages` اضافه کنید:

```typescript
transpilePackages: [
  '@atlas/database', 
  '@atlas/auth',
  '@atlas/NEW_PACKAGE',  // ← اضافه کنید
  // ...
],
```

**لیست کامل فعلی:**
```typescript
transpilePackages: [
  // Core packages
  '@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config', 
  '@atlas/ui', '@atlas/print', '@atlas/persian-date', '@atlas/s3', 
  '@atlas/wp', '@atlas/excel-import', '@atlas/nestjs',
  
  // AI Print packages
  '@aipp/core', '@aipp/ai-providers', '@aipp/image-pipeline', '@aipp/prompt-engine',
  
  // Aatilis packages
  '@aatilis/aapanel', '@aatilis/iranserver', '@aatilis/monitoring', 
  '@aatilis/sms', '@aatilis/zibal'
],
```

#### ج) TypeScript Config (`apps/APP_NAME/tsconfig.json`)

Path alias را در `compilerOptions.paths` اضافه کنید:

```json
{
  "compilerOptions": {
    "paths": {
      "@atlas/NEW_PACKAGE": ["../../packages/core/NEW_PACKAGE/src/index.ts"]
    }
  }
}
```

**نکته:** مسیر باید به فایل entry point اصلی package اشاره کند (معمولاً `src/index.ts`).

---

## 2. مشکلات Import و Module Resolution

### خطای: `Module not found: Can't resolve '@atlas/PACKAGE'`

**علت:** Package در یکی از سه جای بالا تعریف نشده.

**راه‌حل:**
1. چک کنید package در `Dockerfile` کپی شده باشد
2. چک کنید package در `transpilePackages` باشد
3. چک کنید path alias در `tsconfig.json` تعریف شده باشد

### خطای: `Module not found: Can't resolve 'radix-ui'`

**علت:** Import اشتباه - باید از `@radix-ui/react-*` استفاده شود نه `radix-ui`.

**راه‌حل:**
```typescript
// ❌ اشتباه
import { Tabs } from 'radix-ui'

// ✅ درست
import * as Tabs from '@radix-ui/react-tabs'
```

**اسکریپت خودکار فیکس:**
```bash
python3 << 'PYEOF'
import re, os

radix_map = {
    "Accordion": "@radix-ui/react-accordion",
    "AlertDialog": "@radix-ui/react-alert-dialog",
    "Dialog": "@radix-ui/react-dialog",
    "Tabs": "@radix-ui/react-tabs",
    # ... سایر components
}

ui_dir = "apps/etebar/components/ui"
for filename in os.listdir(ui_dir):
    if not filename.endswith('.tsx'):
        continue
    filepath = os.path.join(ui_dir, filename)
    with open(filepath, 'r') as f:
        content = f.read()
    
    for component, package in radix_map.items():
        pattern = rf"import\s+{{\s*{component}\s+as\s+(\w+)\s*}}\s+from\s+'radix-ui'"
        replacement = rf"import * as \1 from '{package}'"
        content = re.sub(pattern, replacement, content)
    
    with open(filepath, 'w') as f:
        f.write(content)
PYEOF
```

---

## 3. مشکلات pnpm و Build Scripts

### خطای: `[ERR_PNPM_IGNORED_BUILDS] Ignored build scripts`

**علت:** pnpm 9+ به صورت پیش‌فرض build scripts را ignore می‌کند.

**راه‌حل:** استفاده از pnpm 8 در Dockerfile:

```dockerfile
RUN npm install -g pnpm@8 --registry ${NPM_REGISTRY}
```

**نکته:** در `.npmrc` این تنظیمات را اضافه کنید:
```
enable-pre-post-scripts=true
ignore-scripts=false
```

---

## 4. Checklist کامل برای Package جدید

هنگام اضافه کردن یک workspace package جدید:

- [ ] Package در `packages/` ساخته شده
- [ ] `package.json` با نام صحیح (`@atlas/NAME` یا `@aipp/NAME` یا `@aatilis/NAME`)
- [ ] Entry point در `package.json` تعریف شده (`main` و `types`)
- [ ] Package در `docker/prod/Dockerfile` کپی می‌شود
- [ ] Package در `apps/*/next.config.ts` در `transpilePackages` اضافه شده
- [ ] Path alias در `apps/*/tsconfig.json` تعریف شده
- [ ] Build موفق: `pnpm --filter APP_NAME build`
- [ ] Docker build موفق: `bash scripts/deploy/turbo-build.sh APP_NAME`

---

## 5. دستورات مفید

### Build محلی
```bash
# Build یک app خاص
pnpm --filter etebar build

# Typecheck
cd apps/etebar && npx tsc --noEmit

# Generate Prisma clients
pnpm --filter @atlas/database db:generate:all
```

### Docker Build
```bash
# Build و push یک app
bash scripts/deploy/turbo-build.sh etebar

# Build بدون cache
docker build --no-cache -f docker/prod/Dockerfile \
  --build-arg APP_NAME=etebar \
  --build-arg NPM_REGISTRY=http://192.168.1.72:8081/repository/npm/ \
  -t localhost:5000/atlas/etebar:latest .

# پاک کردن cache
docker builder prune -af
```

### Debug
```bash
# چک کردن import های اشتباه
grep -r "from 'radix-ui'" apps/etebar/components/ui/

# چک کردن package.json ها
find packages -name "package.json" -exec grep -H "\"name\"" {} \;

# لیست transpilePackages
grep -A 10 "transpilePackages" apps/etebar/next.config.ts
```

---

## 6. ساختار Dockerfile فعلی

```
deps stage (pnpm 8)
  ├─ Copy package.json files
  └─ pnpm install

builder stage (pnpm 8)
  ├─ Copy Prisma engines
  ├─ Copy node_modules from deps
  ├─ Copy source code
  ├─ Generate Prisma clients
  └─ Next.js build

runner stage (slim)
  ├─ Copy standalone output
  ├─ Copy Prisma schemas
  ├─ Copy Prisma engines
  └─ Setup entrypoint
```

---

## 7. نکات مهم

1. **همیشه از pnpm 8 استفاده کنید** - pnpm 9+ مشکل build scripts دارد
2. **Path alias ها باید به `src/index.ts` اشاره کنند** نه به root package
3. **transpilePackages برای همه workspace packages الزامی است**
4. **Dockerfile باید همه package.json ها را کپی کند** - حتی اگر app از آن استفاده نکند
5. **`.dockerignore` باید `node_modules` را exclude کند** تا build سریع‌تر باشد

---

## 8. مثال کامل: اضافه کردن `@atlas/email`

### گام 1: ساخت Package
```bash
mkdir -p packages/core/email/src
cd packages/core/email
```

```json
// package.json
{
  "name": "@atlas/email",
  "version": "1.0.0",
  "main": "src/index.ts",
  "types": "src/index.ts",
  "dependencies": {
    "nodemailer": "^6.9.0"
  }
}
```

```typescript
// src/index.ts
export function sendEmail() { /* ... */ }
```

### گام 2: Dockerfile
```dockerfile
# در deps stage، بعد از سایر packages
COPY packages/core/email/package.json packages/core/email/
```

### گام 3: next.config.ts
```typescript
transpilePackages: [
  // ... سایر packages
  '@atlas/email',  // ← اضافه
],
```

### گام 4: tsconfig.json
```json
{
  "compilerOptions": {
    "paths": {
      "@atlas/email": ["../../packages/core/email/src/index.ts"]
    }
  }
}
```

### گام 5: استفاده
```typescript
// در app
import { sendEmail } from '@atlas/email'
```

### گام 6: تست
```bash
# Build محلی
pnpm --filter etebar build

# Docker build
bash scripts/deploy/turbo-build.sh etebar
```

---

## تاریخچه تغییرات

- **2025-01-12**: مستند اولیه - فیکس مشکلات radix-ui و workspace packages
- مشکلات حل شده:
  - Import های اشتباه `radix-ui` → `@radix-ui/react-*`
  - Package های گم شده در transpilePackages
  - Path alias های گم شده در tsconfig
  - استفاده از pnpm 8 به جای 9+

---

**نکته نهایی:** این checklist را همیشه هنگام اضافه کردن package جدید مرور کنید تا از build موفق Docker اطمینان حاصل کنید.
