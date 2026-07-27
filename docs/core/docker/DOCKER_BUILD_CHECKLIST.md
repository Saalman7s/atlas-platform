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
