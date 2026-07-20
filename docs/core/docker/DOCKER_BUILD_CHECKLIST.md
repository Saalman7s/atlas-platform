# Docker Build Checklist

این مستند راهنمای کامل برای اضافه کردن package های جدید به monorepo و اطمینان از build موفق Docker است.

> **⚠️ برنامه‌ی بازنویسی (هنوز انجام نشده):** بخش «۰» و «۱-الف» زیر — نیاز به اضافه‌کردن هر dependency به `package.json` ریشه و هر package جدید به لیست `COPY` در `docker/prod/Dockerfile` — ناشی از این است که آن Dockerfile کل مونوریپو را با `COPY . .` کپی می‌کند به‌جای اینکه فقط dependency closure واقعی هر اپ را ببرد. `docker/prod/Dockerfile.api` (برای ai-print-api) از قبل این مشکل را با `turbo prune --docker` ندارد. یک بازنویسی برنامه‌ریزی‌شده هست که همین الگو را برای Dockerfile اصلی (اپ‌های Next.js) هم پیاده کند تا این چک‌لیست عملاً کوتاه‌تر شود. تا وقتی آن انجام نشده، این چک‌لیست هنوز معتبر و لازم‌الاجراست.

## مشکلات رایج و راه‌حل‌ها

### 0. اضافه کردن Dependency شخص‌ثالث (npm) که فقط یک app استفاده می‌کند

این پروژه از `node-linker=isolated` در pnpm استفاده می‌کند. تحت این حالت، اگر یک پکیج فقط در `package.json` خودِ یک app (یا یک package داخل `packages/`) اعلام شده باشد — نه در `package.json` ریشه‌ی مونوریپو — pnpm آن را فقط داخل `node_modules` محلیِ همان app نصب می‌کند، نه در `node_modules` ریشه.

`docker/prod/Dockerfile` فقط `node_modules` **ریشه** را کپی می‌کند (`COPY --from=deps /app/node_modules ./node_modules`)، پس هر dependency که فقط app-level باشد در build داکر گم می‌شود:

```
Module not found: Can't resolve 'fuzzball'
```

یا اگر فقط type declaration باشد، خطای TypeScript موقع `next build`:

```
Type error: Could not find a declaration file for module 'adm-zip'.
```

**راه‌حل:** dependency (و در صورت نیاز `@types/*` مربوطه) را در `dependencies`/`devDependencies` ریشه‌ی `package.json` هم اضافه کنید — با همان نسخه‌ای که در app استفاده شده — سپس `pnpm install` بزنید تا `pnpm-lock.yaml` sync شود.

```bash
# مثال: پکیجی که فقط apps/payroll آن را دارد
grep -n '"fuzzball"\|"adm-zip"' apps/payroll/package.json
# همان نسخه را به package.json ریشه اضافه کن، بعد:
pnpm install
```

**نکته:** این خطا معمولاً فقط زمانی خودش را نشان می‌دهد که `--no-cache` بزنید یا وقتی ترتیب مراحل Dockerfile تغییر کند (مثلاً بیلد `@atlas/sms`/`@aipp/core` قبل از `COPY . .`) — چون تا قبل از آن، مرحله‌ای که به `node_modules` ریشه نیاز داشته باشد اجرا نشده بود. برای پیدا کردن همه‌ی این نوع gapها یک‌جا:

```bash
node -e '
const fs=require("fs");
const root=JSON.parse(fs.readFileSync("package.json"));
const rootDeps={...root.dependencies, ...root.devDependencies};
for (const app of ["apps/etebar","apps/payroll","apps/ai-print","apps/mizban","apps/aatilis-panel"]) {
  const p=JSON.parse(fs.readFileSync(app+"/package.json"));
  const deps={...p.dependencies, ...p.devDependencies};
  const missing=Object.keys(deps).filter(d=>!d.startsWith("@atlas/")&&!d.startsWith("@aipp/")&&!d.startsWith("@aatilis/")&&!(d in rootDeps));
  console.log(app, missing);
}'
```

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
      "@atlas/NEW_PACKAGE": ["../../packages/core/NEW_PACKAGE/src"]
    }
  }
}
```

**⚠️ نکته مهم — همه‌ی packageها زیرپوشه‌ی `src/` ندارند.** مسیر alias باید دقیقاً همان جایی باشد که سورس واقعی package هست، نه یک قاعده‌ی ثابت. قبل از نوشتن alias، خودِ package را چک کنید:

```bash
cat packages/core/NEW_PACKAGE/package.json | grep -E '"main"|"types"'
ls packages/core/NEW_PACKAGE/   # آیا زیرپوشه src/ وجود دارد؟
```

مثال: `packages/core/database`, `packages/core/s3`, `packages/core/wp` زیرپوشه‌ی `src/` دارند — ولی `packages/core/ui`, `packages/core/auth`, `packages/core/config`, `packages/core/types` سورسشان مستقیم در ریشه‌ی package است (`main: "./index.ts"`). یک alias اشتباه مثل `["../../packages/core/ui/src"]` باعث می‌شود build با `Module not found: Can't resolve '@atlas/ui'` شکست بخورد — چون آن مسیر اصلاً وجود ندارد، ولی خطا هیچ اشاره‌ای به «مسیر غلط» نمی‌کند، فقط می‌گوید module پیدا نشد.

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

**علت:** pnpm به صورت پیش‌فرض build scripts پکیج‌های شخص‌ثالث (مثل `sharp`, `esbuild`) را ignore می‌کند.

**راه‌حل فعلی پروژه:** پروژه الان روی `pnpm@11.5.0` است (`packageManager` در `package.json` ریشه) — نیازی به pin کردن pnpm 8 نیست. برای build scripts، پکیج‌های مورد نیاز را در `pnpm-workspace.yaml` زیر `onlyBuiltDependencies` لیست کنید:

```yaml
# pnpm-workspace.yaml
onlyBuiltDependencies:
  - sharp
  - "@prisma/client"
  # ...
```

---

## 4. Checklist کامل برای Package جدید

هنگام اضافه کردن یک workspace package جدید:

- [ ] Package در `packages/` ساخته شده
- [ ] `package.json` با نام صحیح (`@atlas/NAME` یا `@aipp/NAME` یا `@aatilis/NAME`)
- [ ] Entry point در `package.json` تعریف شده (`main` و `types`)
- [ ] Package در `docker/prod/Dockerfile` کپی می‌شود
- [ ] Package در `apps/*/next.config.ts` در `transpilePackages` اضافه شده
- [ ] Path alias در `apps/*/tsconfig.json` تعریف شده — **مسیر واقعی سورس را چک کن، همه `src/` ندارند** (بخش ۰ و ۱-ج)
- [ ] هر dependency شخص‌ثالث که این package یا app از آن استفاده می‌کند، در `package.json` **ریشه** هم هست (بخش ۰)
- [ ] Build موفق: `pnpm --filter APP_NAME build`
- [ ] Docker build موفق (با `--no-cache` برای اطمینان از عدم اتکا به cache قدیمی): `bash scripts/deploy/turbo-build.sh APP_NAME`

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
deps stage
  ├─ Copy package.json files (همه‌ی apps/packages)
  └─ pnpm install

builder stage
  ├─ Copy Prisma engines
  ├─ Copy node_modules from deps
  ├─ Copy package.json + pnpm-lock.yaml + pnpm-workspace.yaml ریشه
  ├─ Copy + build @atlas/sms (فقط فایل‌های خودش، قبل از COPY کامل)
  ├─ Copy + build @aipp/core (فقط فایل‌های خودش، قبل از COPY کامل)
  │   └─ symlink این دو در node_modules با فایل واقعی build-شده replace می‌شود
  ├─ Copy بقیه‌ی کد (COPY . .)
  ├─ Generate Prisma clients
  └─ Next.js build (npx next build)

runner stage (slim)
  ├─ Copy standalone output
  ├─ Copy Prisma schemas
  ├─ Copy Prisma engines
  └─ Setup entrypoint
```

**چرا `@atlas/sms` و `@aipp/core` قبل از `COPY . .` build می‌شوند؟** چون `COPY . .` کل مونوریپو را یک لایه‌ی داکر حساب می‌کند — اگر بیلد این دو پکیج بعد از آن باشد، هر تغییر بی‌ربط در هر جای ریپو (یک app دیگر، یک فایل مستند، `docker-compose.prod.yml`) کش این مرحله را باطل می‌کند و باعث rebuild غیرضروری می‌شود. با `COPY` محدود به فایل‌های خودشان، این دو مرحله فقط وقتی خودشان تغییر کنند دوباره اجرا می‌شوند.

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

- **2026-07-18**: بخش ۰ اضافه شد (dependency شخص‌ثالث app-only که باید به `package.json` ریشه hoist شود، به‌خاطر `node-linker=isolated`)؛ قاعده‌ی غلط «همه‌ی path aliasها به `src/index.ts` اشاره می‌کنند» اصلاح شد؛ نکته‌ی pnpm 8 حذف شد (پروژه الان pnpm 11.5.0 + `onlyBuiltDependencies`)؛ دیاگرام Dockerfile بخش ۶ با ترتیب واقعی فعلی (`@atlas/sms`/`@aipp/core` قبل از `COPY . .`) sync شد.
- **2025-01-12**: مستند اولیه - فیکس مشکلات radix-ui و workspace packages
- مشکلات حل شده:
  - Import های اشتباه `radix-ui` → `@radix-ui/react-*`
  - Package های گم شده در transpilePackages
  - Path alias های گم شده در tsconfig
  - استفاده از pnpm 8 به جای 9+

---

**نکته نهایی:** این checklist را همیشه هنگام اضافه کردن package جدید مرور کنید تا از build موفق Docker اطمینان حاصل کنید.
