# Docker Build Checklist

این مستند راهنمای کامل برای اضافه کردن package های جدید به monorepo و اطمینان از build موفق Docker است.

> **✅ حل شد در ۲۰۲۶-۰۷-۲۰:** بخش «۰» و «۱-الف» قبلی (نیاز به اضافه‌کردن هر dependency شخص‌ثالث به `package.json` ریشه، و هر package جدید به لیست `COPY` در `docker/prod/Dockerfile`) با بازنویسی آن Dockerfile روی الگوی `turbo prune --docker` (همان الگوی `docker/prod/Dockerfile.api`) واقعاً حل شدند — نه فقط دور زده شدند. هر اپ حالا فقط dependency closure واقعیِ خودش را می‌سازد، نه کل مونوریپو را. جزئیات و شرط لازم (اینکه هر package باید یک dependency واقعی در `package.json` باشد، نه فقط یک tsconfig path) در بخش «۰» زیر آمده. بخش‌های «۱-ب» (`transpilePackages`) و «۱-ج» (`tsconfig.json` paths) **حل نشدند** — این‌ها Next.js/TypeScript-level هستند، نه Docker-level، و همچنان باید دستی مدیریت شوند.

## مشکلات رایج و راه‌حل‌ها

### 0. اضافه کردن Dependency شخص‌ثالث (npm) که فقط یک app استفاده می‌کند — حل شد

از ۲۰۲۶-۰۷-۲۰، `docker/prod/Dockerfile` دیگر `node_modules` ریشه‌ی کل مونوریپو را کپی نمی‌کند؛ به‌جای آن هر build یک `turbo prune @atlas/<app> --docker` می‌زند که فقط بسته‌های واقعاً import‌شده (طبق دیپندنسی‌های `package.json`، نه tsconfig path) را با تمام third-party dependency هایشان می‌آورد. در نتیجه دیگر لازم نیست dependency شخص‌ثالث یک app به `package.json` ریشه هم اضافه شود — فقط باید در `package.json` خودِ همان app/package باشد، همان‌طور که پیش از این هم منطقاً باید می‌بود.

**شرط لازم برای این‌که `turbo prune` کار کند:** پکیجی که import می‌شود باید یک dependency واقعی در `package.json` باشد (`"@atlas/x": "workspace:*"`)، نه فقط یک alias در `tsconfig.json`'s `paths` + `next.config.ts`'s `transpilePackages`. اگر فقط از طریق tsconfig path استفاده شود، `turbo prune` اصلاً متوجه وابستگی نمی‌شود و آن package را در closure نمی‌آورد (این باگ واقعی هنگام نوشتن Dockerfile جدید کشف و برای ۵ اپ فیکس شد — به تاریخچه‌ی زیر مراجعه کنید). **قبل از اضافه کردن یک package جدید که فقط از طریق tsconfig path import می‌شود، آن را هم به‌عنوان `workspace:*` dependency واقعی در `package.json` مصرف‌کننده اضافه کنید.**

(بخش زیر برای مرجع تاریخی نگه داشته شده — قبل از فیکس، خطای زیر رخ می‌داد چون `docker/prod/Dockerfile` وقت آن فقط `node_modules` **ریشه** را کپی می‌کرد.)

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

**اگر همچنان این خطا دیده شد (بعد از فیکس ۲۰۲۶-۰۷-۲۰) تقریباً همیشه یعنی:** آن package فقط از طریق tsconfig path alias مصرف می‌شود، نه یک `workspace:*` dependency واقعی — پس `turbo prune` آن را در closure نمی‌آورد. راه‌حل: dependency واقعی را به `package.json` app اضافه کنید (نه ریشه)، سپس `pnpm install` بزنید. برای پیدا کردن این نوع gapها یک‌جا (packageهایی که import می‌شوند ولی dependency واقعی نیستند):

```bash
# چک می‌کند آیا یک package در سورس یک app واقعاً import می‌شود اما در
# package.json آن app به‌عنوان dependency واقعی اعلام نشده — یعنی turbo
# prune آن را در closure نمی‌آورد و build داکر (اما نه build محلی، چون
# ts-config path محلی هنوز کار می‌کند) شکست می‌خورد.
PKG='@atlas/NEW_PACKAGE'
for app in etebar payroll ai-print mizban aatilis-panel; do
  used=$(grep -rlE "['\"]${PKG//\//\\/}(['\"/]|$)" apps/$app --include='*.ts' --include='*.tsx' 2>/dev/null | grep -v next.config.ts | wc -l)
  declared=$(node -e "console.log(Object.keys({...require('./apps/$app/package.json').dependencies}).includes('$PKG'))")
  [ "$used" -gt 0 ] && [ "$declared" = "false" ] && echo "⚠️  apps/$app uses $PKG but doesn't declare it"
done
```

### 1. اضافه کردن Workspace Package جدید

هنگامی که یک package جدید در `packages/` اضافه می‌کنید، باید در **دو جا** تغییرات لازم را اعمال کنید (بخش «الف» قدیمی — کپی دستی در `docker/prod/Dockerfile` — دیگر لازم نیست؛ `turbo prune` این را خودکار انجام می‌دهد، به شرطی که package به‌عنوان `workspace:*` dependency واقعی در app اعلام شده باشد، طبق بخش «۰» بالا):

#### الف) Next.js Config (`apps/APP_NAME/next.config.ts`)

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

#### ب) TypeScript Config (`apps/APP_NAME/tsconfig.json`)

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
- [ ] Package به‌عنوان `"@atlas/NAME": "workspace:*"` واقعی در `package.json` هر appای که آن را import می‌کند اضافه شده — **این تنها شرط لازم برای این‌که `turbo prune` آن را در Docker build ببیند** (دیگر نیازی به کپی دستی در Dockerfile نیست)
- [ ] Package در `apps/*/next.config.ts` در `transpilePackages` اضافه شده
- [ ] Path alias در `apps/*/tsconfig.json` تعریف شده — **مسیر واقعی سورس را چک کن، همه `src/` ندارند** (بخش ۱-ب)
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

## 6. ساختار Dockerfile فعلی (بازنویسی‌شده در ۲۰۲۶-۰۷-۲۰، الگوی `turbo prune --docker`)

```
pruner stage
  └─ turbo prune @atlas/${APP_NAME} --docker
       ├─ out/json/ → فقط package.json‌های closure واقعی این app (لایه‌ی قابل‌کش)
       └─ out/full/ → سورس کامل همان closure (شامل packages/core/database کامل،
                       چون حالا یک workspace:* dependency واقعی هر ۵ appه)

builder stage
  ├─ Copy Prisma engines
  ├─ Copy --from=pruner out/json/  →  pnpm install --frozen-lockfile
  ├─ Copy --from=pruner out/full/  (فقط سورس این app + وابستگی‌های واقعی‌اش)
  ├─ Copy packages/tsconfig.base.json (فایل loose، خارج از هر package.json)
  ├─ Generate Prisma client این app + pnpm turbo run build --filter=@atlas/${APP_NAME}...
  └─ pnpm --filter=@atlas/database deploy --prod /prisma-runtime (Prisma CLI closure)

runner stage (slim)
  ├─ Copy standalone output
  ├─ Copy فقط prisma schema/config همین app از /prisma-runtime
  ├─ Copy Prisma engines
  └─ Setup entrypoint
```

**چرا این تغییر مهم است:** قبلاً یک `COPY . .` از کل مونوریپو، لایه‌ی builder همه‌ی ۵ appای Next.js را با هم می‌شکست — تغییر کد در فقط یکی از appها (مثلاً payroll) کش ساخت هر ۵ اپ را باطل می‌کرد. حالا هر app فقط closure واقعی خودش را کپی می‌کند؛ تغییر در یک app دیگر هیچ لایه‌ای از این app را باطل نمی‌کند (تست‌شده: تغییر یک فایل در `apps/etebar`، rebuild کامل `mizban` را ۱۰۰٪ از cache گرفت).

**`@atlas/sms`/`@aipp/core` build قبل از `COPY . .` دیگر لازم نیست** — آن workaround مخصوصِ مشکل `COPY . .`ی قدیمی بود (بیلد این دو پکیج با `tsc` مستقیم به‌جای `pnpm build`، برای دور زدن یک بازنصب کامل ۱۵۰ثانیه‌ای node_modules). چون حالا closure هر app از ابتدا کامل و منسجم است (نه یک subset ناقص از package.jsonها که بعداً کامل می‌شود)، `pnpm turbo run build --filter=@atlas/${APP_NAME}...` معمولی (دقیقاً مثل `docker/prod/Dockerfile.api`) بدون مشکل کار می‌کند و تمام وابستگی‌های workspace (شامل `@atlas/sms`/`@aipp/core`) را به ترتیب صحیح می‌سازد.

**نکته‌ی مهم درباره‌ی `packages/core/database`:** این پکیج قبلاً برای etebar/payroll/ai-print/mizban فقط از طریق tsconfig path alias مصرف می‌شد (نه یک dependency واقعی) — یعنی `turbo prune` آن را نمی‌دید. چون این پکیج علاوه‌بر کدش، حاوی schema/migration/seed هر ۵ app **و** closure لازم برای دیپلوی Prisma CLI (بخش بعدی) است، به‌عنوان `"@atlas/database": "workspace:*"` واقعی به `package.json` هر ۴ app اضافه شد (aatilis-panel از قبل داشت). نتیجه: تمام دایرکتوری `packages/core/database` (شامل `prisma/` هر ۵ اپ) خودکار در closure هر app می‌آید — دیگر نیازی به COPY دستی این پوشه نیست.

**نکته‌ی aatilis-panel:** پوشه‌ی schema آن `packages/core/database/prisma/aatilis` است، نه `.../aatilis-panel` — یک build-arg دوم به‌نام `PRISMA_APP` این mapping را حمل می‌کند (پیش‌فرض برابر `APP_NAME`، override شده روی `aatilis` فقط برای target aatilis-panel در `docker/docker-bake.hcl`).

---

## 7. نکات مهم

1. **پروژه روی pnpm 11.5.0 است** (`packageManager` در `package.json` ریشه) — نیازی به pin کردن نسخه‌ی دیگری نیست.
2. **مسیر path alias دقیقاً باید به محل واقعی سورس اشاره کند** — همه‌ی packageها زیرپوشه‌ی `src/` ندارند (بخش ۱-ب).
3. **transpilePackages برای همه workspace packages مصرف‌شده الزامی است.**
4. **هر package جدید باید یک `workspace:*` dependency واقعی در `package.json` app باشد** — دیگر لازم نیست دستی در Dockerfile کپی شود؛ `turbo prune` این را از روی گراف dependency واقعی خودکار انجام می‌دهد (بخش ۰).
5. **`.dockerignore` باید `node_modules` را exclude کند** تا build سریع‌تر باشد.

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

### گام 2: اضافه کردن به عنوان dependency واقعی app (نه کپی دستی در Dockerfile)
```json
// apps/etebar/package.json
{
  "dependencies": {
    "@atlas/email": "workspace:*"
  }
}
```
سپس `pnpm install` بزنید تا `pnpm-lock.yaml` sync شود. این تنها قدم لازم برای این‌که `turbo prune` این package را در Docker build ببیند.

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

## ۲. Prisma client تولیدشده در `node_modules/@prisma/*` — پاک می‌شود وسط build داکر — حل شد ۲۰۲۶-۰۷-۲۷

**علامت:** `docker build` روی `Dockerfile.api` (یا هر سرویسی که Prisma client را با یک `output` سفارشی در `prisma generate` تولید می‌کند) با ده‌ها خطای TypeScript شکست می‌خورد:
```
error TS2307: Cannot find module '@prisma/ai-print-client' or its corresponding type declarations.
Property 'job' does not exist on type 'PrismaService'.
```
با این‌که همان `RUN npx prisma generate ...` **درست قبل از** `RUN pnpm turbo run build ...` در Dockerfile اجرا شده بود و client واقعاً روی دیسک بود.

**علت واقعی:** `pnpm turbo run build ...` قبل از اجرای هر task، خودش یک بررسی یکپارچگی node_modules در برابر `pnpm-lock.yaml` انجام می‌دهد (رفتار خودکار pnpm ≥11 — همان چیزی که کامنت `ENV CI=true` در Dockerfile به آن اشاره می‌کند). چون `@prisma/ai-print-client` مستقیماً توسط `prisma generate` در `node_modules/@prisma/` نوشته می‌شود و هیچ‌جا به‌عنوان یک dependency واقعی در `package.json` اعلام نشده، pnpm آن را «extraneous» تشخیص می‌دهد و در همین بررسیِ یک‌باره — که فقط یک‌بار در ابتدای کل `pnpm turbo run ...` اجرا می‌شود، نه قبل از هر task — کل پوشه را حذف می‌کند. نتیجه: build تا الان همیشه از یک fresh checkout شکست می‌خورده؛ فقط چون builder-stage داکر معمولاً از cache لایه‌ی قبلی استفاده می‌کرد (و آن لایه‌ی cache از یک زمانی که کد واقعاً کامپایل شده بود مانده بود)، این باگ مخفی مانده بود. با اولین تغییر واقعی در سورس (که cache لایه‌ی builder را باطل می‌کند)، build خراب می‌شود.

**راه‌حل:** به‌جای تکیه بر یک `RUN prisma generate` مستقل در Dockerfile (که قبل از relink خودکار pnpm اجرا می‌شود و بعد پاک می‌شود)، یک اسکریپت `prebuild` به `package.json` همان سرویس اضافه شد که client را **بعد از** relink pnpm، بلافاصله قبل از build خودِ آن پکیج، دوباره تولید می‌کند — چون turbo پکیج‌ها را به ترتیب توپولوژیک می‌سازد و pnpm فقط یک‌بار در همان ابتدای کل فراخوانی relink می‌زند، نه قبل از هر task:
```jsonc
// services/ai-print-api/package.json
"scripts": {
  "prebuild": "cd ../../packages/core/database && npx prisma generate --config=prisma.config.ai-print.ts",
  "build": "nest build"
}
```
`RUN npx prisma generate ...` مستقل در Dockerfile هم نگه داشته شد (لازم است چون `pnpm install --frozen-lockfile` قبل از هر `pnpm run`ی به client نیاز ندارد ولی مراحل بعدی مثل `docker cp` به `/out` به وجودش قبل از آن مرحله متکی‌اند) — نکته‌ی مهم این است که فقط **کپیِ نهایی** به `/out` است که باید تازه باشد، و آن از خروجیِ همین `prebuild` تغذیه می‌شود، نه از آن `RUN` مستقل.

**قاعده‌ی کلی برای هر Prisma client با `output` سفارشی در یک monorepo با `node-linker=isolated`:** اگر client به‌عنوان یک dependency واقعی در هیچ `package.json`ی اعلام نشده، همیشه آن را در یک `prebuild`/`pretest` script تولید کنید، نه در یک مرحله‌ی جدای Dockerfile — وگرنه هر فراخوانی `pnpm turbo run ...`/`pnpm run ...` می‌تواند بی‌صدا پاکش کند.

---

## تاریخچه تغییرات

- **2026-07-27**: بخش «۲» اضافه شد — کشف و فیکس باگ حذف‌شدن `node_modules/@prisma/ai-print-client` توسط بررسی یکپارچگی خودکار pnpm ≥11 وسط `pnpm turbo run build`؛ این باگ از مدت‌ها قبل در fresh buildها وجود داشت ولی به‌خاطر cache لایه‌ی Docker مخفی مانده بود. جزئیات کامل بالا.
- **2026-07-20**: `docker/prod/Dockerfile` روی الگوی `turbo prune --docker` بازنویسی شد (همان الگوی `docker/prod/Dockerfile.api`). بخش «۰» و «۱-الف» قدیمی واقعاً حل شدند (نه فقط دور زده شدند) — به شرط این‌که هر package مصرف‌شده یک `workspace:*` dependency واقعی در `package.json` app باشد. در همین راستا `@atlas/database` به‌عنوان dependency واقعی به `package.json` اپ‌های etebar/payroll/ai-print/mizban اضافه شد (aatilis-panel از قبل داشت)، و `@atlas/auth`/`@atlas/s3` به etebar، `@atlas/auth` به payroll — این‌ها قبلاً فقط از طریق tsconfig path استفاده می‌شدند بدون این‌که در package.json اعلام شده باشند، که برای `turbo prune` نامرئی بود. workaround قدیمیِ build دستی `@atlas/sms`/`@aipp/core` با `tsc` مستقیم قبل از `COPY . .` حذف شد — دیگر لازم نیست، `pnpm turbo run build --filter=@atlas/<app>...` معمولی کار می‌کند. **حل‌نشده و همچنان دستی:** بخش «۱-ب» (`transpilePackages`) و «۱-ج» (`tsconfig.json` paths) — این‌ها Next.js/TypeScript-level هستند، نه Docker-level. تست‌شده: تمام ۵ اپ با `docker build` مستقیم build شدند؛ تغییر فایل در `apps/etebar` باعث نشد هیچ لایه‌ای از rebuild `mizban` از cache خارج شود.
- **2026-07-18**: بخش ۰ اضافه شد (dependency شخص‌ثالث app-only که باید به `package.json` ریشه hoist شود، به‌خاطر `node-linker=isolated`)؛ قاعده‌ی غلط «همه‌ی path aliasها به `src/index.ts` اشاره می‌کنند» اصلاح شد؛ نکته‌ی pnpm 8 حذف شد (پروژه الان pnpm 11.5.0 + `onlyBuiltDependencies`)؛ دیاگرام Dockerfile بخش ۶ با ترتیب واقعی فعلی (`@atlas/sms`/`@aipp/core` قبل از `COPY . .`) sync شد.
- **2025-01-12**: مستند اولیه - فیکس مشکلات radix-ui و workspace packages
- مشکلات حل شده:
  - Import های اشتباه `radix-ui` → `@radix-ui/react-*`
  - Package های گم شده در transpilePackages
  - Path alias های گم شده در tsconfig
  - استفاده از pnpm 8 به جای 9+

---

**نکته نهایی:** این checklist را همیشه هنگام اضافه کردن package جدید مرور کنید تا از build موفق Docker اطمینان حاصل کنید.

---

## منتقل از `AGENTS.md` ریشه — نکات عملیاتی ساخت/دیپلوی مشترک (۱۴۰۵/۰۸/۰۵، کارت A2 در EXC-M2)

> این بخش عیناً از بخش «Docker & Production» ریشه‌ی `AGENTS.md` منتقل شد تا آن فایل زیر
> ۱۵ کیلوبایت بماند؛ هیچ قاعده‌ای حذف نشده. متن اصلی انگلیسی بود و دست‌نخورده مانده.
> قواعد ایمنی («فقط stack اپ خودت را بالا بیاور»، جدول dependency closure، استثنای
> always-on) در خودِ `AGENTS.md` ماندند — این‌جا فقط جزئیات ابزار/ساخت/رجیستری است.

> Host-level tooling for this lives in the ops repo:
> `aatilis_ops/tools/dev-stack/dev_stack.py`. It reads this compose file's
> `depends_on` graph live, so it always matches the monorepo. The stack list is
> per-machine, in `~/.config/dev-stack.toml` — copy `dev-stack.toml.example` once:
>
> ```bash
> dev_stack.py status atlas          # per-app, with memory and always-on markers
> dev_stack.py only vakil-yar        # keep this app + its deps + always-on, stop the rest
> dev_stack.py up etebar payroll     # add apps
> dev_stack.py gc                    # stop infra nothing depends on any more
> ```
>
> It refuses to stop `kalapix`/`bazaar` or any service they depend on. Add
> `--dry-run` to any of these to see the plan without touching anything.
>
> ⚠️ **That refusal list is now out of date for `kalapix`** (see the exception
> above). The list is hard-coded in `dev_stack.py`, which lives in `aatilis_ops`
> — a different repo, so it is not this repo's to change. Until someone updates
> it there, the tool will still refuse to stop `kalapix`; that is the tool being
> stale, not a rule you have to honour.

**Prisma engines:** Binary engines are not downloaded at build time. The pre-downloaded binaries live in `.prisma-engines/` and are COPY'd into images at build time. Both `schema-engine` (for `migrate deploy`/`generate`) and `libquery_engine` (for runtime queries) are needed — though with Prisma 7's driver adapters (see `AGENTS.md`'s "Prisma 7 conventions"), the query engine is no longer actually used at app runtime; it's kept around because the CLI/schema engine path still wants it configured.

**Dockerfiles:**
- `docker/prod/Dockerfile` — Next.js apps (etebar, payroll, ai-print, mizban, aatilis-panel), selected via `--build-arg APP_NAME=<app>`. Rewritten 2026-07-20 to use `turbo prune --docker` (same pattern as `Dockerfile.api` below) — each app installs/builds only its own real dependency closure, not the whole monorepo. aatilis-panel also needs `--build-arg PRISMA_APP=aatilis` (its Prisma schema dir is `packages/core/database/prisma/aatilis`, not `.../aatilis-panel`; every other app's schema dir matches `APP_NAME` exactly, so `PRISMA_APP` defaults to `APP_NAME`). See `docs/core/docker/DOCKER_BUILD_CHECKLIST.md` for the full rationale and what this did/didn't fix.
- `docker/prod/Dockerfile.api` — NestJS ai-print-api service (uses `turbo prune --docker`)
- `docker/core/Dockerfile` — Shared dev base image (`atlas-core:dev`)
- Builds are driven through `docker/docker-bake.hcl` + `scripts/deploy/turbo-build.sh <app|all>` (wraps `docker buildx bake`), not raw `docker build` — this is what sets per-target tags/build-args consistently. When editing `turbo-build.sh`'s tag handling, never use `--set "*.tags=..."`: the `*` wildcard applies to every target, so building `all` collapses every app's tags onto whichever image finishes last (this actually happened — an "etebar"-tagged image ended up containing payroll's build). Override the `TAG`/`REGISTRY` HCL *variables* instead (via matching env vars, since `--set` is for target attributes, not variables), and let each target's own `tags = [...]` in the bake file do the rest.

**Production image naming** follows the standard OCI registry format for push to the private registry:
```
registry.aatilis.ir/atlas/<service>:latest
# e.g. registry.aatilis.ir/atlas/ai-print-api:latest
#      registry.aatilis.ir/atlas/etebar:latest
```
Push with: `docker compose -f docker-compose.prod.yml --env-file .env.production push`

**npm registry:** Switchable between a local Nexus mirror (`localhost:8081` on the host) and `https://registry.npmjs.org/` — single source of truth is `./scripts/dev/set-npm-registry.sh <url>`, which updates `.npmrc`, `docker/.npmrc`, `docker-bake.hcl`, and the Dockerfiles' `ARG NPM_REGISTRY` defaults together. Never hand-edit the registry in just one of those files — they'll drift. The bake default is `http://localhost:8081/...`, **not** `host.docker.internal`: bake builds with `network=host` and drops `add-hosts` under it, so `host.docker.internal` only resolved on the laptop by accident (systemd-resolved serving `/etc/hosts`) and was `ENOTFOUND` on the office build server (1405-07-13). Bridge-network consumers (`docker/.npmrc` in dev containers, Dockerfile ARG defaults for plain `docker build --add-host`) keep `host.docker.internal`. A build host without a local Nexus overrides with `NPM_REGISTRY=<url>` in the environment. Nexus is faster on a fast connection close to the host but is itself a resource-constrained local JVM process; under heavy concurrent load (e.g. building all 6 apps at once) it can be just as slow as the public registry, so switching registries doesn't reliably fix concurrency-related timeouts — see the BuildKit cache mounts below for what actually helps. **The Nexus mirror is a hard infrastructure dependency of every `pnpm` run on the host** — the repo `.npmrc` points at `http://localhost:8081/repository/npm/`, so a host `pnpm install` fails or stalls when the `nexus` container is down. It is deliberately outside `docker-compose.dev.yml` (verified: `grep -n nexus docker-compose.dev.yml` returns nothing), so it is not part of `dev_stack.py` and not in the per-app dependency table — and since nothing auto-starts after a reboot, a card that touches `pnpm install` will silently stall with no useful error. **Steady state, settled by Saeed 1405/07/07:** Nexus stays, and the mirror is the registry — the repo `.npmrc` and `docker/.npmrc` already say so, so nothing in this repo changes. The `~/.npmrc` pointed at `registry.npmjs.org` that `docs/core/ops/BROWSER_TESTING.md` §۶ recorded is a host-level leftover outside this repo and is not the repo's business. The one operational consequence: **start the `nexus` container before any host `pnpm` run** — it is not in `docker-compose.dev.yml` and nothing auto-starts it after a reboot.

🟢 **Correction, 1405/07/21 (2026-10-13), later the same day: the mirror works — do NOT start a `nexus` container on dev, and there is nothing blocked here.** An earlier version of this note (session `SMO-M5`) said the container "does not exist" and that every host `pnpm` run therefore fails. The first half was a true local observation and the second half was a wrong inference from it. **What was actually measured** (`CORE-M13` on the office-server side, relayed by `PMO-M1`, plus an independent check by `SMO-M6`): the `nexus` container runs on **LXC 102 (infra)**, not on dev; on dev, `socat` forwards `localhost:8081` / `:5000` / `:5001` to `192.168.2.10`. `curl http://localhost:8081/repository/npm/is-odd` returns **200**, and `pnpm add is-odd` with this repo's `.npmrc` succeeded in **0.9 s**. So the instruction above ("start the nexus container before a host `pnpm` run") is simply **not needed on dev** — the mirror is already reachable; `docker start nexus` failing on dev is expected and means nothing. ⚠️ The repository path is **`npm`**, not `npm-group` — the latter 404s. If a host `pnpm` run does fail, send the exact error text, repo path and user to «مدیر — سرور دفتر / فاز ۰ (ادامه ۹)» rather than switching registries. Calling binaries directly (`packages/core/database/node_modules/.bin/prisma … --config …`, `node_modules/.bin/next`, `node_modules/.bin/eslint`) is still a fine habit — it skips pnpm's auto-install entirely — but it is a preference now, not a workaround.

🔴 **A `NO_MATCHING_VERSION` error is not a mirror outage — pin down, do not switch registries.** (1405/07/08, shaback A0 card 3.) `pnpm dlx knip` unpinned failed with `ERR_PNPM_NO_MATCHING_VERSION` for `@oxc-project/types@^0.150.0`. The cause is that two packages' proxy caches in Nexus are **out of sync with each other** — `@oxc-project/types` tops out at `0.147.0` while `oxc-parser` goes to `0.152.0` — so a tool whose latest release spans both is unresolvable inside the mirror while each package individually looks fine. The fix is to **pin the tool down to a version the mirror already has** (`knip@6.34.0`, whose `oxc-parser@^0.147.0` resolves exactly), not to point at `registry.npmjs.org`. The paragraph above covers mirror *timeouts*; this is a different failure mode with a different fix, and they look nothing alike: a timeout stalls, this one fails immediately with a version range in the message.

**BuildKit cache mounts (persist on this daemon across builds, wiped by `docker builder prune`/`docker system prune` but NOT by `docker image prune -a`/`docker container prune`):**
- `pnpm-store` — pnpm's content-addressable package store (`--store-dir`). Populated incrementally; content is reused across all 6 apps regardless of which app downloads a given package first.
- `corepack-cache`, `node-gyp-cache` — avoid re-fetching the pnpm binary / native-module Node headers on every layer.
- `pnpm-metadata` (mounted with `sharing=locked`, target `/root/.cache/pnpm`) — pnpm's own registry-metadata cache. Required specifically because `pnpm deploy` (used to produce the Prisma CLI runtime closure) does **not** honor `--trust-lockfile`/`npm_config_trust_lockfile` at all and always re-verifies every lockfile entry's publish date against the registry; without this shared, serialized cache, all 6 apps' concurrent `pnpm deploy` steps stampede the registry at once (this caused a real ~85-minute failure, `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`). Plain `pnpm install` **does** honor `--trust-lockfile`, but pnpm silently ignores that same setting when placed in `.npmrc` and run as root (every RUN step here) — it has to be passed as the `--trust-lockfile` CLI flag or `npm_config_trust_lockfile` env var, never via `.npmrc`.
- **(Obsolete as of 2026-07-20, kept here for history)** The `sms`/`ai-print/core` sub-package builds used to call `tsc` directly instead of `pnpm build`, to dodge a ~150s full node_modules recreate that happened because only a partial package.json subset was copied in before `COPY . .` ran. Since the `turbo prune` rewrite gives each app a complete, self-consistent closure from the start (not a partial subset filled in later), that workaround is gone — a normal `pnpm turbo run build --filter=@atlas/${APP_NAME}...` (same as `Dockerfile.api`) now builds `@atlas/sms`/`@aipp/core` and the app itself in correct dependency order without issue.

`.dockerignore` excludes `.buildcache/` (the local `docker-bake.hcl` layer-cache dir) — if it's ever missing from there, every build's context transfer silently balloons by several GB.

**Sanity check:** `pnpm install`/`pnpm-lock.yaml`/`pnpm-workspace.yaml` are fragile — `pnpm-workspace.yaml`'s `packages:` glob is what makes this a **49**-project workspace at all (10 `apps` + 24 `packages/core` + 7 `packages/aatilis` + 4 `packages/ai-print` + 3 `services` + the root — measured 1405/07/09, when shaback became the 10th app; the number this paragraph carried before that was `27` and had gone stale, which is worse than useless here: a real clobber down to ~30 still reads as "fine" against a threshold of 27). If any `pnpm install` output ever says `Scope: all N workspace projects` with N far below that (or `turbo prune`/`pnpm --filter` can't find a package that's clearly on disk), suspect `pnpm-workspace.yaml` or `pnpm-lock.yaml` got overwritten rather than a real dependency bug — `git diff pnpm-workspace.yaml pnpm-lock.yaml` first, `git checkout` to restore if so, then `pnpm install --frozen-lockfile` to confirm it's clean before doing anything else.

**Workspace packages in Docker:** `@aipp/*` and `@atlas/*` packages are pnpm workspace symlinks. In production images, they are copied as full directories into `node_modules/` — not as symlinks — because symlink targets don't exist in the runner stage.

**`turbo prune` only sees real `package.json` dependencies, not tsconfig path aliases.** Several packages used to be wired into an app only via `tsconfig.json`'s `compilerOptions.paths` + `next.config.ts`'s `transpilePackages`, without a matching `"@atlas/x": "workspace:*"` entry in that app's `package.json` — this worked fine locally and under the old whole-repo `COPY . .` Dockerfile, but `turbo prune @atlas/<app> --docker` silently drops anything not in the real dependency graph. `@atlas/database` hit this for etebar/payroll/ai-print/mizban (only aatilis-panel had it as a real dep) and was added as an explicit `workspace:*` dependency to all four during the 2026-07-20 rewrite — it's genuinely a build-time dependency (Prisma schema/migrations/seed scripts + the CLI closure `pnpm --filter=@atlas/database deploy` needs), so declaring it is the correct fix, not a workaround. When adding a new workspace package to an app, always add the real dependency entry — see `docs/core/docker/DOCKER_BUILD_CHECKLIST.md` §0 for the detection script.
