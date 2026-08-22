# پرامپت فاز ۰ — اسکلت + سه بستهٔ هسته

> این پرامپت را در `/home/saeed/projects/atlas-platform` اجرا کنید.
> هر فاز پرامپت مستقل خودش را دارد؛ این فقط فاز ۰ است.

---

پروژه‌ای به نام KalaPix (یک ابزار پایتونی مدیریت تصاویر محصولات سوپرمارکت) قرار است به این مونوریپو منتقل شود. پلن کامل مهاجرت در `docs/kalapix/MIGRATION_PLAN.md` است.

**قبل از هر کاری این‌ها را بخوان:**
1. `docs/kalapix/MIGRATION_PLAN.md` — کل سند، ولی به‌ویژه بخش «۴.۱ رشد پلتفرم» و «فاز ۰»
2. `AGENTS.md` ریشهٔ مخزن — قراردادهای Prisma 7، `turbo prune`، pnpm، و داکر
3. `services/ai-print-api/` — الگویی که سرویس جدید باید از آن تقلید کند

**فقط فاز ۰ را پیاده کن.** هیچ منطق کسب‌وکاری، هیچ مدل Prisma، و هیچ مهاجرت داده‌ای در این فاز نیست.

---

## بخش الف — رشد پلتفرم (اول این را انجام بده)

اصل حاکم پلن این است: هر چیزی که مفهوم دامنهٔ کالاپیکس در آن نیست و app دیگری می‌تواند مصرفش کند، در `packages/core` نوشته می‌شود نه داخل app. سه بستهٔ زیر خروجی همین اصل‌اند.

### الف‑۱. پرکردن `@atlas/nestjs`

این بسته الان فقط یک `export {}` با کامنتی است که دقیقاً محتوای آیندهٔ خودش را وعده داده. آن وعده را عملی کن:

- `StructuredLoggerService` و `RateLimitMiddleware` را از `services/ai-print-api/src/common/` به این بسته **ارتقا** بده.
- `services/ai-print-api` از این پس آن‌ها را از `@atlas/nestjs` import کند؛ نسخهٔ محلی حذف شود.
- **رفتار نباید هیچ تغییری کند.** این یک جابه‌جایی است، نه بازنویسی.

### الف‑۲. ساخت `@atlas/crypto`

`services/ai-print-api/src/common/provider-key-encryption.service.ts` یک پیاده‌سازی کامل و آزموده‌شدهٔ AES-256-GCM با پیشوند `encv1:` دارد. تنها مشکلش این است که نام متغیر محیطی (`AIPP_ENCRYPTION_KEY`) در آن هاردکد شده.

- بسته را با نام env var **قابل تنظیم** بساز (از طریق constructor یا options).
- `ai-print-api` روی آن مهاجرت کند و همچنان `AIPP_ENCRYPTION_KEY` را بخواند — یعنی هیچ داده‌ای که الان رمزنگاری شده نباید ناخوانا شود.
- کالاپیکس بعداً از همین بسته برای رمزنگاری `wc_secret` و `wp_app_password` استفاده می‌کند.

### الف‑۳. ساخت `@atlas/jobs`

یک بستهٔ عمومی برای کار با BullMQ، با الهام از `services/ai-print-api/src/jobs/` ولی **بدون هیچ وابستگی به مدل‌های Prisma خاص**:

- کارخانهٔ ساخت `Queue` با پیکربندی اتصال Redis از env
- صف dead-letter
- تنظیمات پیش‌فرض backoff و attempts
- گزارش پیشرفت و لغو job

⚠️ `services/ai-print-api` را در این فاز روی `@atlas/jobs` مهاجرت **نده** — طبق پلن آن کار فاز ۸ است، بعد از اینکه کالاپیکس بسته را در عمل اثبات کرد. فقط بسته را بساز و کالاپیکس از آن استفاده کند.

**شرط قطعی بخش الف:** بعد از این سه تغییر، `pnpm --filter @atlas/ai-print-api test` باید سبز بماند.

---

## بخش ب — اسکلت کالاپیکس

### ب‑۱. اسکیمای Prisma (خالی)

- `packages/core/database/prisma/kalapix/schema.prisma` — فقط بلوک `generator` و `datasource`، بدون هیچ مدلی.
- `packages/core/database/prisma.config.kalapix.ts`
- اسکریپت‌های `db:generate:kalapix` و `db:push:kalapix` در `@atlas/database`

طبق قرارداد Prisma 7 مخزن: بلوک `datasource` **نباید** `url` داشته باشد؛ URL در فایل config می‌آید با fallback امن (نه helper سخت‌گیر `env()` که موقع build خطا می‌دهد).

### ب‑۲. `services/kalapix-api`

سرویس NestJS 11 با تقلید از ساختار `ai-print-api`:
- `main.ts`، `app.module.ts`، ماژول health با endpoint `/health`
- بارگذار env
- `PrismaService` با driver adapter (`new PrismaClient({ adapter: new PrismaPg({...}) })`) — نه `datasources.url`
- استفاده از `@atlas/nestjs` و `@atlas/jobs`
- ثبت پنج صف پلن با prefix `kalapix`: `ingest`, `optimize`, `fetch`, `snapp`, `sync` — فقط ثبت، بدون processor واقعی

### ب‑۳. `services/kalapix-worker`

اسکلت worker با entrypoint جدا که به همان صف‌ها وصل می‌شود و فعلاً فقط لاگ می‌زند. **بدون Playwright** — آن فاز ۷ است.

### ب‑۴. `apps/kalapix`

اپ Next.js 16 با `@atlas/ui` (Metronic) و `@atlas/auth`، یک صفحهٔ داشبورد خالی. الگو را از یکی از appهای موجود بگیر.

### ب‑۵. زیرساخت dev

- در `docker-compose.dev.yml`: دیتابیس `kalapix_db`، باکت MinIO به نام `kalapix-images`، و سه سرویس `kalapix`, `kalapix-api`, `kalapix-worker` هم‌سبک با ورودی‌های موجود.
- در `package.json` ریشه: `dev:kalapix`, `dev:kalapix-api`, `dev:kalapix-worker`

---

## قیدهای اجباری

- ⚠️ **هر وابستگی workspace را به‌صورت واقعی در `package.json` اعلام کن** (`"@atlas/database": "workspace:*"` و مانند آن). طبق AGENTS.md، `turbo prune` فقط dependencyهای واقعی را می‌بیند و path aliasهای tsconfig را نادیده می‌گیرد — این قبلاً یک بار باعث خرابی build شده است.
- بسته‌های زیر `packages/` نباید alias محلی `@/*` را import کنند.
- نام فایل‌ها `kebab-case`، کلاس‌های Nest `PascalCase` و هر فایل یک کلاس.
- رجیستری npm را دستی در هیچ فایلی ویرایش نکن؛ فقط `./scripts/dev/set-npm-registry.sh` منبع حقیقت است.
- `docker/prod/*` و `docker-compose.prod.yml` و `docker-bake.hcl` را در این فاز **دست نزن** — آن‌ها فاز ۸ هستند.
- مخزن پایتون `/home/saeed/projects/kalapix` را **تغییر نده**؛ فقط برای خواندن به آن مراجعه کن.
- commitها به فرمت Conventional Commits با scope `kalapix` یا نام بسته.

## معیار پذیرش

همهٔ این‌ها باید برقرار باشند و خروجی‌شان را گزارش کن:

```bash
pnpm install --frozen-lockfile     # تعداد پروژه‌های workspace باید ۲۷ → ۳۳ شود
pnpm typecheck                     # تمیز
pnpm lint                          # تمیز
pnpm --filter @atlas/ai-print-api test   # سبز — رگرسیون نداشته باشیم
```

به‌علاوه: `pnpm dev:kalapix-api` بالا بیاید و `/health` کد ۲۰۰ برگرداند.

## خارج از محدوده

مدل‌های Prisma، مهاجرت داده از SQLite، انتقال تصاویر، هر منطق کسب‌وکاری کالاپیکس، Playwright، کلاینت ووکامرس، و هر تغییری در پیکربندی production.

## گزارش پایانی

در پایان بنویس:
1. چه چیزی ساخته شد (فهرست مسیرها)
2. خروجی چهار دستور بالا
3. هر جایی که از پلن منحرف شدی و چرا
4. هر چیزی در پلن که موقع پیاده‌سازی غلط یا مبهم بود — این برای اصلاح پلن قبل از فاز ۱ لازم است
