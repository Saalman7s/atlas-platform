# تاریخچه تغییرات — KalaPix

---

## فاز ۱ — اسکیما + مهاجرت داده + پایهٔ تاکسونومی
**تاریخ:** ۱۴۰۵/۰۵/۳۰ | **commit:** `aef16dc8`

### بستهٔ هسته — `@atlas/persian-text` 🆕

بستهٔ جدید `packages/core/persian-text` ساخته شد و `@atlas/excel-import` به آن وابسته شد (نه کپی موازی):

- **`normalize-persian.ts`** — کد استخراج‌شده از `@atlas/excel-import`؛ تبدیل حروف/اعداد عربی به فارسی
- **`normalize-barcode.ts`** — `normalizeBarcode()`: ارقام فارسی/عربی → لاتین، حذف فاصله/خط‌تیره؛ `isValidBarcode()`: اعتبارسنجی EAN-8/EAN-13/GTIN-14
- **`fuzzy-similarity.ts`** — `fuzzySimilarity()` بر پایهٔ bigram Jaccard برای تطابق نام برند/دسته؛ `findBestMatch()` با آستانهٔ قابل تنظیم
- `@atlas/excel-import/src/normalize-persian.ts` به re-export از `@atlas/persian-text` تبدیل شد (سازگاری معکوس حفظ شد)

### اسکیمای Prisma — 17 مدل

`packages/core/database/prisma/kalapix/schema.prisma` با پاک‌سازی‌های بخش ۶ مهاجرت‌نامه:

**زیرسیستم تاکسونومی (جدید — جایگزین `category_tree`/`category_map`):**
- `TaxonomyTerm` — `kind ∈ {category, brand, ...}` با درخت خودمرجع (`parentId`)
- `TaxonomyMap` — نگاشت term داخلی → ترم ووکامرس هر سایت
- `ProductTerm` — انتساب چندبه‌چند محصول به نود تاکسونومی

**پاک‌سازی‌های اسکیما:**
| جدول | تغییر |
|---|---|
| `sites` | `wcSecret`/`wpAppPassword` رمزنگاری‌شده (`encv1:` prefix با `@atlas/crypto`) |
| `products` | `rawBrand`/`rawCategory` (متن آزاد حفظ) + FK به `product_terms`؛ `snapp_brand` حذف (یکسان با `brand`)؛ `version`/`source_version` ادغام |
| `images` | `sha256Hash` ادغام از `sha256_hash`+`file_hash`؛ `md5_hash` حذف؛ `storageKey` stub (فاز ۲)؛ `filepath` حفظ (rollback) |
| `matches` | `method` ادغام از `method`+`match_method` |
| `issues` | `barcode` ادغام از `barcode`+`related_barcode`؛ `details` ادغام از `data`+`details` |
| `operation_log` | `siteId` بدون FK (داده‌های قدیمی `siteId=0` دارند) |

**چندمستأجری:** `tenantId String @default("default")` + ایندکس مرکب روی `sites`/`products`/`images`/`sku_map`

تأیید: `pnpm --filter @atlas/database db:push:kalapix` → اسکیما روی `kalapix_db` اعمال شد ✅

### اسکریپت‌های مهاجرت

**`services/kalapix-api/scripts/migrate-from-sqlite.ts`:**
- خواندن با `better-sqlite3` (read-only)، نوشتن به Postgres با `PrismaClient` (driver adapter)
- حفظ ID اصلی در تمام جداول (سلامت FKها و ارجاعات بیرونی)
- ترتیب درج: sites → products → images → snapp_products → store_products → sku_map → matches → sync_statuses → snapp_matches → image_candidates → issues → operation_logs → processing_state → wp_sync_log → taxonomy → brands
- رمزنگاری `wc_secret`/`wp_app_password` هنگام درج (نه پس از آن)
- بازنشانی sequence‌های Postgres پس از هر جدول با `setval(pg_get_serial_sequence(...))`
- تبدیل `category_tree`/`category_map` → `taxonomy_terms`/`taxonomy_maps` با `kind='category'` (اگر جدول وجود داشت)
- نرمال‌سازی ۲۵۰ برند متن‌آزاد `products.brand` → نودهای `taxonomy_terms kind='brand'` + پر کردن `product_terms`

**`services/kalapix-api/scripts/verify-migration.ts`:**
- مقایسهٔ تعداد ردیف تمام ۱۴ جدول اصلی + ۲ جدول تاکسونومی/productTerm
- ۶ کوئری تجمیعی: `images.verified`، `sync_status.pending`، `issues.resolved`، `image_candidates.approved`، `snapp_matches.confirmed`، `products.unique_barcodes`
- خروجی رنگ‌بندی‌شده با `✅`/`❌`، خروجی exit code 1 در صورت شکست

**اجرا:**
```bash
KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
SQLITE_PATH="/.../kalapix_backup_pre_bulk_reject_20260720_210420.db" \
pnpm --filter @atlas/kalapix-api migrate:sqlite

# پس از مهاجرت
pnpm --filter @atlas/kalapix-api verify:sqlite
```

### تغییرات زیرساخت

- `pnpm-workspace.yaml`: `better-sqlite3` به `allowBuilds` و `onlyBuiltDependencies` اضافه شد (ماژول native، نیاز به build دارد)
- `services/kalapix-api/package.json`: `better-sqlite3`، `@atlas/persian-text`، `tsx`، `@types/better-sqlite3` اضافه شد؛ اسکریپت‌های `migrate:sqlite`/`verify:sqlite`
- `services/kalapix-api/tsconfig.json`: پوشهٔ `scripts/` از `rootDir` جدا شد

### معیار پذیرش — تأیید شده

```
✅ pnpm --filter @atlas/database db:generate:kalapix   → کار کرد
✅ pnpm --filter @atlas/database db:push:kalapix        → اسکیما اعمال شد
✅ pnpm --filter @atlas/ai-print-api test               → بدون رگرسیون (1/1)
✅ pnpm --filter @atlas/kalapix-api typecheck           → بدون خطا
```

---

## فاز ۰ — اسکلت + سه بستهٔ هسته
**تاریخ:** ۱۴۰۵/۰۵/۳۰ | **commit:** `43ffe5b2`

### بستهٔ هسته — `@atlas/nestjs`

`StructuredLoggerService` و `createRateLimitMiddleware` از `services/ai-print-api/src/common/` به `packages/core/nestjs/src/` منتقل شدند. ai-print-api حالا از بسته import می‌کند (فایل‌های اصلی حذف شدند — ردیف `D` در git status).

### بستهٔ هسته — `@atlas/crypto`

`AesGcmService` (AES-256-GCM) با env var قابل تنظیم (`envKey`/`devFallback`) ساخته شد. رمزنگاری at-rest با پیشوند `encv1:` برای تمایز plaintext از ciphertext.

### بستهٔ هسته — `@atlas/jobs`

کارخانهٔ صف BullMQ: `createQueue`/`createDeadLetterQueue`/`buildRedisConnection` با backoff، گزارش پیشرفت و لغو. بدون هیچ مدل Prisma خاصی — عمومی برای همهٔ سرویس‌ها.

### سرویس `kalapix-api`

NestJS 11 با:
- `HealthModule` (endpoint `GET /health`)
- `PrismaService` با Prisma 7 driver adapter (`PrismaPg`)
- `QueuesModule` با ۵ صف BullMQ: `kalapix:ingest`/`optimize`/`fetch`/`snapp`/`sync`
- `env.loader.ts` با اولویت: `.env.local > .env > process.env`

### اسکیمای Prisma (خالی)

`packages/core/database/prisma/kalapix/schema.prisma` (فقط generator + datasource، بدون `url`) و `prisma.config.kalapix.ts` با fallback امن برای Docker build.

### زیرساخت

- `docker-compose.dev.yml`: سرویس‌های `kalapix-postgres` (`kalapix_db`) و `kalapix-api`/`kalapix-worker`/`kalapix` اضافه شدند
- `package.json` ریشه: اسکریپت `dev:kalapix-api`
- `packages/core/database/package.json`: اسکریپت‌های `db:generate:kalapix`/`db:push:kalapix`/`db:migrate:kalapix`
