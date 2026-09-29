# A1 — اسکلت `apps/shaback` (کپی بی‌تغییر + هم‌راستایی با مونوریپو)

| | |
|---|---|
| **مدل** | Sonnet 5 · high |
| **پیش‌نیاز** | A0 ✅ (`docs/shaback/audit/A0-*.md` موجود) |
| **خروجی** | `apps/shaback` در کانتینر dev روی `:3015` بالا، ورود واقعی کار می‌کند، همهٔ صفحات همان رفتار مبدأ |
| **مالکیت** | `apps/shaback/**` · بلاک `shaback` در `docker-compose.dev.yml` · خطوط `dev:shaback`/`build:shaback` در `package.json` ریشه · configuration `shaback` در `.claude/launch.json` · ردیف A1 در `docs/shaback/ROADMAP.md` |
| **لازم نیست** | Prisma، `packages/core/database`، `docker/postgres/init-databases.sh`، NextAuth، `@atlas/auth` — شبک DB و NextAuth ندارد (D1، D10) |

---

## ۰ — اول از کاربر بپرس (AskUserQuestion)

1. **Sentry** (`@sentry/nextjs`، ۳ فایل config؛ هیچ اپ دیگر اطلس ندارد): نگه‌داشتن همان‌طور · حذف · نگه‌داشتن ولی غیرفعال تا تصمیم پلتفرمی؟ — پیشنهاد: نگه‌داشتن همان‌طور (D10).
2. **زبان‌های stub** `ar/de/es/ch` (۵۵ خطی): حفظ در A (پیشنهاد، D10) یا حذف الان؟
3. **فهرست حذف `A0-dead-code.md`:** فایل‌ها و dependencyهای «بی‌مصرف تأییدشده» (تعداد را نشان بده) در همین فاز حذف شوند؟ — پیشنهاد: بله، به‌جز «مشکوک‌ها».
4. **آدرس backend برای مرورگر** در dev: `http://localhost:8000` یا IP شبکه (برای تست با گوشی/ایتا)؟

---

## ۱ — بخوان

`docs/shaback/PLAN.md` §۴ (مرجع کپی) و §۵ (T1–T5، T14) · `docs/shaback/audit/A0-baseline.md` · `A0-dead-code.md` · `A0-env.md` · `docs/core/playbook/NEW_APP.md` §۶ تله‌های ۱ و ۲

---

## ۲ — کارت

**۱. کپی درخت از baseline** (نه از working tree مخزن شبک):
```bash
mkdir -p apps/shaback
git -C /home/saeed/projects/shaback archive <BASELINE> frontend | tar -x --strip-components=1 -C apps/shaback
rm -f apps/shaback/{Dockerfile,pnpm-lock.yaml,package-lock.json,tsconfig.tsbuildinfo,documentation.html,README.md,next.config.mjs}
```
سپس حذف‌های تأییدشده در سؤال ۳ — **فقط** همان فهرست.

**۲. `apps/shaback/package.json`:**
- `name: "@atlas/shaback"` · `"dev": "next dev -p 3015"` · `"start": "next start -p 3015"` · `"build": "next build"` · `"lint": "eslint ."` · `"typecheck": "tsc --noEmit"`
- هر dependency که در `apps/etebar/package.json` هم هست → **نسخهٔ etebar** (از جمله `next: "*"`، `react 19.2.4`، `i18next ^26.0.10`، `react-i18next ^17.0.7`، `zod 4.3.6`، `tailwindcss 4.2.1`، `@tailwindcss/postcss 4.2.1`، `@tanstack/react-query 5.90.21`). بقیه → نسخهٔ شبک.
- اضافه: `"@atlas/ui": "workspace:*"`، `"@atlas/persian-date": "workspace:*"` (مصرف در A2).
- حذف: `eslint-config-next`/prettier-pluginها اگر `eslint.config.js` مرجع لازم ندارد؛ dependencyهای سؤال ۳.

**۳. کانفیگ‌ها — از `apps/mizban` کپی کن:**
- `tsconfig.json` → `paths` فقط `"@/*": ["./*"]` + ورودی‌های `@atlas/ui` و `@atlas/persian-date` عین mizban. (ورودی‌های `@atlas/database`/`@atlas/auth` را نیاور.)
- `next.config.ts` → بدون `outputFileTracingIncludes` پریزما؛ `transpilePackages: ['@atlas/ui', '@atlas/persian-date']`؛ `turbopack.root` همان. اگر سؤال ۱ = نگه‌داشتن: خروجی را با `withSentryConfig(nextConfig, { silent: true, hideSourceMaps: true })` بپیچ (از `next.config.mjs` مبدأ).
- `postcss.config.mjs` · `eslint.config.js`.

**۴. alias تک‌مسیره (T3):**
```bash
cd apps/shaback
grep -rl "@/partials/" --include=*.ts --include=*.tsx . | xargs sed -i "s#@/partials/#@/app/components/partials/#g"
grep -rl "@/layouts/"  --include=*.ts --include=*.tsx . | xargs sed -i "s#@/layouts/#@/app/components/layouts/#g"
grep -rnE "from '@/(partials|layouts)/" --include=*.ts* . | wc -l   # باید 0
```

**۵. i18n (T4):** `providers/i18n-provider.tsx` را از `apps/etebar/providers/i18n-provider.tsx` کپی کن (init **sync در module scope**، سمت سرور و کلاینت). از فایل مبدأ شبک فقط این‌ها را حفظ کن: `resources` (همهٔ زبان‌های سؤال ۲)، `fallbackLng: 'fa'`، و بلوک `detection` (`order: ['localStorage']`، `lookupLocalStorage: 'language'`) **با کامنت دلیلش**. `useLanguage` و به‌روزرسانی `dir` روی `languageChanged` همان مبدأ.
کلیدهای `atlasUi` را از `apps/etebar/i18n/messages/{fa,en}.json` به فایل‌های هم‌نام شبک اضافه کن (فقط کلیدهای غایب).

**۶. zod 4 (T5):** `pnpm --filter @atlas/shaback typecheck` → فقط خطاهای ناشی از API zod را با معادل v4 درست کن. **هیچ تغییر منطق.**

**۷. health:** `app/api/health/route.ts` از `apps/etebar/app/api/health/route.ts`، با `app: 'shaback'`. اگر `proxy.ts` مسیر را می‌گیرد: `/api` در `PUBLIC_PATHS` مبدأ هست و `matcher` هم `api` را استثنا کرده — تأیید کن.

**۸. compose:** بلاک `mizban` در `docker-compose.dev.yml` را کپی کن و:
- `APP_NAME: shaback` · `container_name: atlas-shaback-dev` · `ports: ['3015:3000']`
- `environment`: `NODE_ENV`، `NEXT_TELEMETRY_DISABLED`، و **صریحاً** همهٔ `NEXT_PUBLIC_*` جدول `A0-env.md` (T2 — در `.env.development` مشترک نگذار؛ `NEXT_PUBLIC_API_URL` عمومی است و با اپ دیگر تداخل می‌کند). مقدار `NEXT_PUBLIC_API_URL` = جواب سؤال ۴.
- حذف: متغیرهای `*_DATABASE_URL`/`PRISMA_*`، volume `.prisma-engines`، volume uploads، `depends_on.db`.
- `package.json` ریشه: `"dev:shaback": "pnpm --filter @atlas/shaback dev"`، `"build:shaback": "pnpm --filter @atlas/shaback build"`.
- `.claude/launch.json`: `{ "name": "shaback", "runtimeExecutable": "pnpm", "runtimeArgs": ["--filter", "@atlas/shaback", "dev"], "port": 3015, "autoPort": true }`

**۹. backend شبک برای dev (T1):** در `/home/saeed/projects/shaback/.env` (مخزن شبک، gitignore) `FRONTEND_URL=http://localhost:3015` (یا IP سؤال ۴) — **به کاربر بگو که این را تغییر دادی**؛ کامیت نمی‌شود (ت۵ PITFALLS). backend را restart کن.

---

## ۳ — شرط قبولی (قابل مشاهده)

```bash
pnpm install                                                   # روی هاست
pnpm --filter @atlas/shaback typecheck                          # 0 خطا
pnpm --filter @atlas/shaback build                              # موفق
docker compose -f docker-compose.dev.yml up -d shaback
curl -s -o /dev/null -w '%{http_code}' localhost:3015/api/health # 200
```
در مرورگر (`preview_start` با نام `shaback`):
- [ ] `/signin` فارسی و RTL؛ ورود با کاربر dev (A0 سؤال ۲) → `/dashboard` یا `/welcome`
- [ ] کنسول: **صفر** hydration mismatch؛ درخواست به `:8000` بدون خطای CORS
- [ ] یک صفحه از هر اسلایس باز شود: `/posts/all` · `/workspace/all` · `/account/security/overview` · `/admin` (با مدیر)
- [ ] عرض ۳۷۵: منوی پایین دیده شود
- [ ] متن کامپوننت‌های `@atlas/ui` (مثل «در حال بارگذاری...») فارسی باشد

## ۴ — کامیت

```
feat(shaback): A1 — bring shaback frontend into the monorepo
```
مسیرهای مالکیت فقط. در گزارش: هر فایل gitignore که لمس شد (`.env` مخزن شبک)، فهرست حذف‌ها، هر خطای typecheck که **منطق** می‌خواست و دست نخورد.
