# پلن تبدیل پروژه Etebar به Multi-App Platform

## هدف کلی
تبدیل پروژه تک‌برنامه‌ای etebar به یک پلتفرم core با معماری monorepo که شامل دو app مجزا باشد:
1. **App اعتبار** (Etebar) - سامانه کسر از حقوق
2. **App فیش حقوقی** (Payroll) - سامانه مدیریت و نمایش فیش حقوقی

## ساختار نهایی
```
core/
├── apps/
│   ├── etebar/      # سامانه کسر از حقوق
│   └── payroll/     # سامانه فیش حقوقی
├── packages/
│   ├── ui/          # کامپوننت‌های مشترک
│   ├── database/    # Prisma schema مشترک
│   ├── auth/        # احراز هویت
│   ├── config/      # تنظیمات
│   └── types/       # Type definitions
└── metronic/        # قالب مرجع

## فازهای اجرایی

### فاز 1: Setup Monorepo و ساختار پایه
**مدت زمان تخمینی**: 1 روز

**تسک‌های کلیدی**:
- ایجاد ساختار پوشه‌های core
- تنظیم pnpm workspace
- انتقال پروژه فعلی به apps/etebar
- تنظیم package.json ها
- کامیت: "feat: setup monorepo structure"

**خروجی**: ساختار monorepo آماده با etebar در apps/

---

### فاز 2: استخراج Shared Packages
**مدت زمان تخمینی**: 2-3 روز

**تسک‌های کلیدی**:
- استخراج UI components به packages/ui
- جداسازی Prisma schema به packages/database
- استخراج auth logic به packages/auth
- ایجاد packages/config و packages/types
- تنظیم dependencies بین packages
- کامیت‌های جداگانه برای هر package

**خروجی**: 5 package مشترک قابل استفاده در هر دو app

---

### فاز 3: Refactor App اعتبار
**مدت زمان تخمینی**: 2 روز

**تسک‌های کلیدی**:
- تغییر imports به packages مشترک
- حذف کدهای تکراری
- تست عملکرد کامل app
- رفع باگ‌های احتمالی
- کامیت: "refactor: migrate etebar to use shared packages"

**خروجی**: App اعتبار با استفاده از packages مشترک

---

### فاز 4: ایجاد App فیش حقوقی - Skeleton
**مدت زمان تخمینی**: 1 روز

**تسک‌های کلیدی**:
- ایجاد ساختار apps/payroll
- Setup Next.js config
- ایجاد مدل‌های داده (PayrollSlip, PayrollContract)
- ایجاد layout و صفحه اصلی
- کامیت: "feat: create payroll app skeleton"

**خروجی**: ساختار پایه app فیش حقوقی

---

### فاز 5: پیاده‌سازی ویژگی‌های App فیش حقوقی
**مدت زمان تخمینی**: 3-4 روز

**تسک‌های کلیدی**:
- API routes (CRUD فیش‌ها، پیمان‌ها)
- صفحات dashboard (لیست، جزئیات، آپلود)
- فرم آپلود تکی و دسته‌ای
- مدیریت پیمان‌ها
- نمایش فیش برای پرسنل
- سیستم دسترسی (RBAC)
- کامیت‌های جداگانه برای هر feature

**خروجی**: App فیش حقوقی کامل و آماده استفاده

---

## دستورالعمل‌های اجرا برای Claude

### قبل از شروع هر فاز:
1. فایل `.md` مفصل فاز را مطالعه کن
2. لیست تسک‌ها را بررسی کن
3. از ساختار فعلی پروژه مطلع شو

### حین اجرای هر تسک:
1. تسک را کامل پیاده‌سازی کن
2. تست کن که کار می‌کند
3. یک کامیت با پیام مشخص بزن
4. گزارش مختصر به کاربر بده

### فرمت گزارش بعد از هر تسک:

✅ تسک انجام شد: [نام تسک]
📝 تغییرات: [خلاصه تغییرات]
💾 کامیت: [پیام کامیت]
⏭️ تسک بعدی: [نام تسک بعدی]

### فرمت کامیت‌ها (Conventional Commits):
- `feat(scope): [توضیح]` - ویژگی جدید- مثال: `feat(payroll): add payslip upload API`
- `refactor(scope): [توضیح]` - بازسازی کد
  - مثال: `refactor(etebar): migrate to shared auth package`
- `fix(scope): [توضیح]` - رفع باگ
  - مثال: `fix(ui): resolve button alignment issue`
- `chore(scope): [توضیح]` - کارهای عمومی
  - مثال: `chore(monorepo): setup pnpm workspace`
- `docs: [توضیح]` - تغییرات مستندات
- `test(scope): [توضیح]` - اضافه کردن تست

**Scope می‌تواند باشد**: `etebar`, `payroll`, `ui`, `database`, `auth`, `config`, `types`, `monorepo`
---

## نکات مهم

1. **استفاده مجدد از Metronic**: از layout و کامپوننت‌های موجود استفاده کن
2. **Multi-tenant**: Organization به عنوان tenant اصلی
3. **Shared Personnel**: جدول Personnel در هر دو app مشترک است
4. **RBAC**: نقش‌های جدید برای payroll اضافه شود
5. **File Storage**: از سیستم فایل موجود برای PDFها استفاده کن


## محدودیت‌های فنی مهم برای Agent

### ⚠️ محدودیت حجم خروجی در هر Patch
- **هر patch نباید بیشتر از 1200 توکن خروجی داشته باشد**
- اگر تسکی نیاز به کد بیشتری دارد:
  1. آن را به چند patch کوچک‌تر تقسیم کن
  2. هر patch را جداگانه اجرا و کامیت کن
  3. در آخر یک بار دیگر کل کد را چک کن
  4. اگر مشکلی بود، با یک patch نهایی اصلاح کن

### مثال تقسیم‌بندی:
- Patch 1: ایجاد فایل و interface‌ها (< 1200 token)
- Patch 2: پیاده‌سازی logic اصلی (< 1200 token)
- Patch 3: تست و رفع باگ (< 1200 token)
- Patch 4: بررسی نهایی و اصلاحات (< 1200 token)

## ارتباط با مستندات دیگر

### docs/etebar/PROJECT_CONTEXT.md
- **قبل از شروع هر فاز، حتماً PROJECT_CONTEXT.md را مطالعه کن**
- این فایل شامل:
  - معماری کامل سامانه کسر از حقوق (Etebar)
  - فرآیندهای کسب‌وکار دقیق
  - مدل‌های داده و روابط
  - نقش‌ها و دسترسی‌ها
  - الزامات امنیتی و عملکردی

### پروپوزال فیش حقوقی
- الزامات کامل app فیش حقوقی در فایل پروپوزال آمده
- شامل: نقش‌ها، ماژول‌ها، گزارشات، و احراز هویت

## نکات مشترک بین Etebar و Payroll

### داده‌های مشترک:
- **Personnel**: جدول پرسنل در `packages/database` مشترک است
- **Organization**: هر دو app از همان organization استفاده می‌کنند
- **Authentication**: سیستم احراز هویت یکسان (OTP برای پرسنل، Password برای مدیران)

### نقش‌های جدید برای Payroll:
- `FINANCE_MANAGER`: مدیر مالی که فیش‌ها را آپلود می‌کند
- `CONTRACT_ADMIN`: مدیر قراردادها (پیمان‌ها)
- نقش `EMPLOYEE` در هر دو app مشترک است

### ذخیره‌سازی فایل:
- از سیستم فایل موجود برای PDF فیش‌ها استفاده کن
- مسیر: `/uploads/payslips/{organizationId}/{year}/{month}/`

## چک‌لیست قبل از شروع هر فاز

- [x] PROJECT_CONTEXT.md را خواندم
- [x] پروپوزال مربوطه را بررسی کردم
- [x] ساختار فعلی پروژه را چک کردم (`git status`, `tree`)
- [x] dependencies موجود را بررسی کردم
- [x] تسک‌های فاز را به patch‌های < 1200 توکن تقسیم کردم
- [x] برنامه کامیت‌ها را مشخص کردم


---

## استراتژی Deployment و Containerization

### Development
- یک `docker-compose.yml` با دو app service
- هر دو app در یک network مشترک
- `node_modules` از root monorepo mount می‌شود (read-only)
- `payroll-app` با profile جداگانه — تا فاز 4 غیرفعال است
- Focus: سرعت توسعه

### Production — سرور مرکزی (Cloud/Hybrid)
- **Deployment Type**: `CLOUD` یا `HYBRID`
- هر دو app روی یک سرور
- Nginx reverse proxy برای routing
- Backup متمرکز و مانیتورینگ یکپارچه

### Production — سرور مشتری (On-Premise)
- **Deployment Type**: `ON_PREMISE`
- کانتینرهای جداگانه برای هر app
- دیتابیس local با backup خودکار
- **هدف**: پایداری در صورت قطع اینترنت
- هر app می‌تواند مستقل کار کند
- Sync دوره‌ای با سرور مرکزی هنگام اتصال اینترنت

### نکات مهم
- Schema دیتابیس در هر سه حالت یکسان است (`packages/database`)
- Migration strategy باید با توجه به on-premise طراحی شود
- سیستم sync برای همگام‌سازی داده بین on-premise و cloud

---

## نکات مهم فنی — حاصل از تجربه فاز 1

### ساختار node_modules (بسیار مهم)

- **همه dependencies فقط در `package.json` روت تعریف می‌شوند**
- `core/apps/*/package.json` فقط `name`، `scripts`، و config مخصوص app (مثل `prisma`) دارد — **هیچ dependency نباید اینجا اضافه شود**
- `node_modules/` فقط در روت پروژه وجود دارد و توسط docker-compose به صورت read-only mount می‌شود
- اگر app خاصی پکیج اضافه‌ای خواست، باز هم در `package.json` روت اضافه می‌شود

**دستور نصب پکیج جدید:**
```bash
# از روت پروژه
pnpm add <package-name>

# اگر فقط devDependency است
pnpm add -D <package-name>
```

### Docker — نکات حیاتی

- **Dockerfile از image موجود (`etebar-app:latest`) build می‌کند** — به registry اینترنتی نیاز ندارد
- هیچ‌گاه `npm install` یا `pnpm install` داخل Dockerfile اجرا نشود — node_modules از host mount می‌شود
- اگر image پایه وجود نداشت، باید ابتدا یک image اولیه از روی یک base image موجود ساخته شود
- **npm registry:** از `https://mirror-npm.runflare.com` استفاده شود (در `.npmrc` روت تنظیم شده)
- **docker registry:** `mirror-docker.runflare.com` ممکن است در دسترس نباشد — `daemon.json` را بررسی کن

**ساختار volume های docker:**
```
./core         → /app/core        (delegated — source code)
./node_modules → /app/node_modules (read-only — از host)
named volume   → /app/core/apps/<name>/.next  (cache جداگانه هر app)
```

**rebuild image (فقط وقتی entrypoint.sh تغییر کرد):**
```bash
DOCKER_BUILDKIT=1 docker build --pull=false -t etebar-app -f docker/dev/Dockerfile .
docker compose up -d etebar-app
```

### Migration و Prisma

- **Migration فقط توسط `etebar-app` اجرا می‌شود** (در entrypoint.sh)
- اگر DB داده داشت ولی `_prisma_migrations` جدول نداشت، باید baseline زد:
```bash
docker compose run --rm --entrypoint sh etebar-app -c "
  node_modules/.bin/prisma migrate resolve --applied <migration_name> \
    --schema=./core/apps/etebar/prisma/schema.prisma
"
```
- `prisma/migrations/` را همیشه track کن — فقط `prisma/generated/` باید ignore شود
- schema اصلی در `core/apps/etebar/prisma/schema.prisma` است (تا فاز 2 که به `packages/database` منتقل می‌شود)

### Git — قوانین

- فایل‌های auto-generated هرگز commit نشوند: `*.tsbuildinfo`، `next-env.d.ts`، `pnpm-lock.yaml` داخل apps
- `metronic/` داخل هر app نباید track شود (فقط reference template است)
- فایل‌های docker، `.gitignore`، `.npmrc` فقط در روت پروژه نگهداری می‌شوند — داخل app کپی نشوند
- هر app یک `.gitignore` مخصوص خودش نداشته باشد — `.gitignore` روت کافی است

### راه‌اندازی در محیط جدید (onboarding)

```bash
# 1. clone
git clone <repo>
cd etebar

# 2. نصب dependencies روی host
pnpm install --registry https://mirror-npm.runflare.com

# 3. env file
cp .env.example .env.development
# مقادیر لازم را پر کن

# 4. بالا آوردن سرویس‌ها
docker compose up -d

# 5. در اولین اجرا روی DB جدید، migration خودکار اجرا می‌شود
# اگر DB از قبل داده داشت، baseline بزن (دستور بالا)
```

### Payroll App

- تا پایان فاز 3، `payroll-app` با `profiles: payroll` غیرفعال است
- برای فعال کردن در فاز 4:
```bash
docker compose --profile payroll up -d payroll-app
```
- پورت: `3003`

---

## نکات مهم فنی — حاصل از تجربه فاز 2 و 3

### ساختار packages و resolve (بسیار مهم)

- **packages در node_modules نیستند** — آن‌ها فایل‌های local هستند در `core/packages/`
- برای resolve شدن `@etebar/*` در هر app، باید **دو جا** تنظیم شود:
  1. **tsconfig.json** — path aliases برای TypeScript:
  ```json
  "paths": {
    "@etebar/database": ["../../packages/database/src/index.ts"],
    "@etebar/auth":     ["../../packages/auth/index.ts"],
    "@etebar/types":    ["../../packages/types/index.ts"],
    "@etebar/config":   ["../../packages/config/index.ts"],
    "@etebar/ui":       ["../../packages/ui/index.ts"]
  }
  ```
  2. **next.config.ts** — transpilePackages برای bundler:
  ```ts
  transpilePackages: ['@etebar/database', '@etebar/auth', '@etebar/types', '@etebar/config', '@etebar/ui']
  ```
- از `workspace:*` در package.json ها **استفاده نکن** — همه چیز از طریق path aliases resolve می‌شود
- هر app جدید (مثل payroll) باید همین دو تنظیم را داشته باشد

### مسیر واقعی packages

| Package | مسیر index |
|---|---|
| `@etebar/database` | `core/packages/database/src/index.ts` |
| `@etebar/auth` | `core/packages/auth/index.ts` |
| `@etebar/types` | `core/packages/types/index.ts` |
| `@etebar/config` | `core/packages/config/index.ts` |
| `@etebar/ui` | `core/packages/ui/index.ts` |

### ساختار فعلی پس از فاز 3

- `core/apps/etebar/lib/db.ts` → re-export از `@etebar/database` (singleton prisma با نام `db`)
- `core/apps/etebar/lib/auth.ts` → re-export از `@etebar/auth`
- `core/apps/etebar/lib/rbac.ts` → re-export از `@etebar/auth`
- `core/apps/etebar/lib/current-user.ts` → re-export از `@etebar/auth`
- `core/apps/etebar/prisma/` → **حذف شد**؛ schema و migrations اکنون در `core/packages/database/prisma/`
- `core/packages/database/prisma/seed.ts` → seed فایل منتقل شده، اجرا از entrypoint.sh
- **UI components در etebar دست نخورده‌اند** (components/ui/, components/common/) — ۶۶۴ فایل از `@/components/ui/` استفاده می‌کنند که تغییر آن‌ها ریسک بالا دارد

### packages/auth — وابستگی‌های داخلی

- `packages/auth/lib/auth.ts` از `@etebar/database` (نه `@/lib/db`) import می‌کند
- `packages/auth/lib/current-user.ts` از `./auth` (نه `@/lib/auth`) import می‌کند
- `packages/auth/lib/rbac.ts` از `@etebar/database` (نه `@prisma/client`) import می‌کند
- `packages/auth/index.ts` باید **هم named exports و هم default export** داشته باشد:
  ```ts
  export * from './lib/auth'
  export { default } from './lib/auth'  // ← این خط مهم است
  export * from './lib/rbac'
  export * from './lib/current-user'
  ```

### Rebuild Image

- هر بار که `docker/dev/entrypoint.sh` تغییر کند، باید image rebuild شود:
  ```bash
  docker compose build etebar-app
  docker compose up -d etebar-app
  ```
- **`docker compose restart`** کافی نیست اگر entrypoint تغییر کرده باشد — باید rebuild کنی

### Seed

- seed فایل اکنون در `core/packages/database/prisma/seed.ts` است
- اجرا از `entrypoint.sh`: `node_modules/.bin/tsx core/packages/database/prisma/seed.ts`
- `prisma.seed` config در `core/packages/database/package.json` تنظیم شده
