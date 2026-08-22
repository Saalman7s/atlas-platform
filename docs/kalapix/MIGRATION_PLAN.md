# پلن انتقال KalaPix به پلتفرم اطلس

> تاریخ تدوین: ۱۴۰۵/۰۵/۲۹ (2026-08-20)
> مبدأ: `/home/saeed/projects/kalapix` (Python 3.12) — مقصد: `/home/saeed/projects/atlas-platform`

---

## ۰. تصمیمات تثبیت‌شده

| موضوع | تصمیم |
|---|---|
| بک‌اند | پورت کامل به TypeScript — `services/kalapix-api` با NestJS 11 + BullMQ |
| دیتابیس | مهاجرت SQLite → PostgreSQL + Prisma 7 |
| ذخیره‌سازی تصاویر | MinIO/S3 از طریق `@atlas/s3` |
| فرانت | بازنویسی کامل در `apps/kalapix` با Next.js 16 + Metronic (`@atlas/ui`) |
| روش مهاجرت | فازبندی strangler — در هر فاز خروجی TS با پایتون مقایسه می‌شود |
| چندمستاجری | تک‌مستاجر، ولی `tenantId` از ابتدا در اسکیما |
| اسکرپرها | worker جدا با Playwright headless؛ کوکی‌ها از DB/secret نه mount فایرفاکس |
| دیپلوی | هم dev و هم prod (bake + `registry.aatilis.ir`) |
| دسته‌بندی | در کالاپیکس پایتون **تمام می‌شود**؛ سپس پورت می‌شود (نه بازسازی) |
| برندها | **مستقیم در اطلس ساخته می‌شوند، بعد از فاز ۱** — هرگز در پایتون نوشته نمی‌شوند |

---

## ۱. وضعیت مبدأ (اندازه‌گیری‌شده)

**کد:** ۱۵٬۱۴۰ خط پایتون در ۲۷ ماژول. اما توزیع آن گمراه‌کننده است:

| دسته | خطوط | سرنوشت |
|---|---|---|
| `dashboard/ui.py` — HTML رشته‌ای | ۱٬۸۴۲ | **دور ریخته می‌شود** |
| `database.py` — SQL خام + migrationهای دستی | ۱٬۹۲۶ | جایگزین با Prisma (~۹۰٪ حذف) |
| `dashboard/api.py` — روی `http.server` استاندارد | ۱٬۲۱۶ | بازنویسی به controller/service (~۳۰۰ خط) |
| `db_repair.py` + shimها | ۲۱۶ | حذف — تبدیل به migration |
| **منطق واقعی و ارزشمند** | **~۷٬۰۰۰** | **پورت واقعی همین‌جاست** |

منطق ارزشمند: `image_dispatcher.py` (۱۸۲۱)، `snapp_fetcher.py` (۱۶۵۸)، `iranian_fetcher.py` (۶۱۲)، `sync_engine.py` (۵۳۶)، `scanner.py` (۳۵۶)، `sku_bridge.py` (۳۲۳)، `bertina_fetcher.py` (۳۱۹)، `site_manager.py` (۲۷۸)، `reporter.py` (۲۵۵)، `digikala_fetcher.py` (۲۴۳)، `playwright_fetcher.py` (۲۲۲)، `category_tree.py` (۱۹۰)، `wc_api.py` (۱۸۶)، `wp_api.py` (۱۶۹)، `excel_processor.py` (۱۵۴)، `matcher.py` (۱۳۴)، `exporter.py` (۱۳۲)، `optimizer.py` (۱۲۳)، `normalizer.py` (۱۴۲)، `deduplicator.py` (۸۴)، `placeholder_manager.py` (۸۵).

**داده:** SQLite ۱۴۵MB، ۱۶ جدول:

```
issues          160,367      images           56,814      matches      56,841
products         32,330      sync_status      30,951      store_products 28,272
image_candidates 19,817      sku_map           4,416      operation_log  4,223
snapp_matches     1,802      snapp_products    1,453      sites              1
category_tree/category_map/wp_sync_log/processing_state ≈ 0
```

**فایل:** ۱.۵GB تصویر / ۴٬۴۴۷ فایل در `Pictures-List-Kala` + `kalapix_output/` (شامل ۹ بکاپ ۱۴۵MB‌ی که منتقل نمی‌شوند).

**وابستگی‌های خارجی:** `selenium` (digikala, bertina)، `playwright`، `Pillow`، `pandas`/`openpyxl`، `requests`. سرور HTTP بدون فریم‌ورک (`http.server` + `ThreadingHTTPServer`).

---

## ۲. وضعیت مقصد و آنچه از قبل آماده است

اطلس یک monorepo کاملاً TypeScript است و **هیچ فایل پایتونی ندارد** — کالاپیکس اولین سرویس غیر-TS می‌شد که این پلن آن را منتفی می‌کند.

**قابل استفادهٔ مجدد (تأیید شده):**

| بستهٔ اطلس | جایگزینِ چه چیزی در کالاپیکس |
|---|---|
| `@atlas/excel-import` (شامل `normalize-persian.ts`) | `excel_processor.py` + بخشی از `normalizer.py` |
| `@atlas/s3` (`S3Service`, `BUCKETS`) | ذخیره‌سازی فایل روی دیسک |
| الگوی `services/ai-print-api/src/jobs/` (BullMQ) | `dashboard/job_manager.py` + watcherهای systemd |
| `@atlas/ui` (Metronic)، `@atlas/auth` | `dashboard/ui.py` |
| `@atlas/persian-date`، `@atlas/database`، `@atlas/config` | متفرقه |
| `sharp` (از قبل در `allowBuilds`) | `optimizer.py` (Pillow) |

**⚠️ آنچه در اطلس وجود ندارد و باید ساخته شود:** برخلاف انتظار اولیه، `@atlas/wp` فقط ۹۱ خط امضای webhook برای پلاگین ai-print است و `@aatilis/woocommerce` فقط ۴۷ خط تأیید امضای webhook. **کلاینت REST ووکامرس (`wc/v3`) و آپلود مدیای وردپرس در اطلس وجود ندارد** و باید از صفر به‌عنوان بستهٔ جدید `packages/core/woocommerce` نوشته شود (فاز ۵).

---

## ۳. پاسخ به سؤال کارایی

**افت کارایی نخواهید داشت؛ در مجموع سریع‌تر می‌شود.**

- بار کاری غالب **I/O-bound** است: اسکرپ HTTP، فراخوانی REST ووکامرس، آپلود مدیا. Node در این الگو حداقل هم‌سطح پایتون است و بر خلاف پیاده‌سازی فعلی (thread pool پشت `ThreadingHTTPServer`) درگیر GIL نیست.
- تنها بخش **CPU-bound** یعنی resize/WebP: `sharp` روی libvips معمولاً ۳ تا ۵ برابر سریع‌تر از Pillow است.
- **Playwright** اصالتاً Node-native است؛ دو fetcher مبتنی بر selenium هم مستقیماً به Playwright منتقل می‌شوند و یک وابستگی کمتر می‌ماند.
- **اکسل:** pandas از `xlsx` سریع‌تر است، ولی در مقیاس ۳۲هزار ردیف بی‌اهمیت است.
- **دیتابیس:** Postgres با ایندکس درست، روی جدول ۱۶۰هزار ردیفی `issues` بهتر از SQLite تک‌فایلی عمل می‌کند.

**ریسک واقعی سرعت نیست، صحت است** — دو نقطه:
1. نرمال‌سازی و فازی‌مچینگ فارسی (`normalizer.py` + `matcher.py`)
2. سلکتورهای اسکرپرها

هر دو در فازبندی زیر با golden test پوشش داده شده‌اند.

---

## ۴. معماری هدف

```
atlas-platform/
├── apps/
│   └── kalapix/                      # Next.js 16 + Metronic — داشبورد
├── services/
│   ├── kalapix-api/                  # NestJS 11 — API + صف‌ها
│   └── kalapix-worker/               # BullMQ worker + Playwright (ایمیج جدا)
├── packages/core/
│   ├── woocommerce/                  # 🆕 کلاینت WC REST v3 + WP media
│   └── database/prisma/kalapix/      # اسکیمای canonical
└── docker/prod/
    ├── Dockerfile.api                # پارامتری می‌شود (ARG SERVICE_NAME)
    └── Dockerfile.kalapix-worker     # 🆕 بر پایهٔ ایمیج playwright
```

**چرا worker جدا:** ایمیج Playwright با مرورگر headless چند صد مگابایت است. جدا نگه‌داشتنش، ایمیج API را سبک نگه می‌دارد و اسکرپ سنگین، API را کند نمی‌کند. هر دو از یک workspace package کد مشترک برمی‌دارند.

**صف‌ها (BullMQ، prefix `kalapix`):**

| صف | جایگزین چه چیزی |
|---|---|
| `kalapix:ingest` | `scan`, `ingest`, `process`, `match` |
| `kalapix:optimize` | `optimize`, `deduplicate` |
| `kalapix:fetch` | `run_image_fetch`, `image_fetch_watcher.py` |
| `kalapix:snapp` | `run_snapp_fetch`, `run_wecobox_bulk_approval` |
| `kalapix:sync` | `run_sync`, `wp-sync`, `run_pre_check` |

---

## ۵. نگاشت ماژول‌به‌ماژول

| مبدأ (Python) | مقصد (TypeScript) | نکته |
|---|---|---|
| `config.py` | `services/kalapix-api/src/config/` + `.env` | `COLUMN_ALIASES` و `ARABIC_TO_PERSIAN_MAP` به بستهٔ مشترک |
| `database.py` | `packages/core/database/prisma/kalapix/schema.prisma` + repositoryها | ~۹۰٪ حذف |
| `db_repair.py` | migrationهای Prisma | حذف می‌شود |
| `normalizer.py` | ادغام در `@atlas/excel-import/normalize-persian.ts` | باید diff گرفته شود |
| `excel_processor.py` | `@atlas/excel-import` | |
| `scanner.py` | `src/ingest/scanner.service.ts` | |
| `matcher.py` | `src/matching/matcher.service.ts` | **golden test لازم** |
| `deduplicator.py` | `src/matching/dedupe.service.ts` | md5/sha256 → `crypto` |
| `optimizer.py` | `src/images/optimizer.service.ts` | Pillow → `sharp` |
| `exporter.py` / `reporter.py` | `src/reports/` | |
| `sku_bridge.py` | `src/sku/sku-bridge.service.ts` | |
| `category_tree.py` | `src/taxonomy/` — بخش ۵.۲ | **در جریان توسعه؛ ساده نیست** |
| `site_manager.py` | `src/sites/` | |
| `placeholder_manager.py` + `assets/placeholder.png` | `src/sites/placeholder.service.ts` | فایل باینری asset هم منتقل شود |
| `wc_api.py` + `wp_api.py` | 🆕 `packages/core/woocommerce` | از صفر — شامل `settings/*` نه فقط `products/*` |
| `wordpress.py` | — | بررسی شود؛ به‌نظر legacyِ `wp_api.py` است |
| `sync_engine.py` | `src/sync/` + صف `kalapix:sync` | |
| `image_dispatcher.py` | `services/kalapix-worker/src/dispatcher/` | بزرگ‌ترین تکه |
| `snapp_fetcher.py` | `.../fetchers/snapp.ts` | |
| `iranian_fetcher.py` | `.../fetchers/iranian.ts` | |
| `digikala_fetcher.py` | `.../fetchers/digikala.ts` | selenium → Playwright |
| `bertina_fetcher.py` | `.../fetchers/bertina.ts` | selenium → Playwright |
| `playwright_fetcher.py` | `.../fetchers/browser.ts` | |
| `dashboard/job_manager.py` | BullMQ | |
| `dashboard/jobs.py` | processorهای صف | |
| `dashboard/api.py` | controllerهای Nest | ۲۸ endpoint |
| `dashboard/ui.py` | `apps/kalapix` | بازنویسی کامل |
| `__main__.py` (۲۷ فرمان CLI) | `nestjs-command` یا endpoint ادمین | |
| `image_fetch_watcher.py`, `wecobox_bulk_watcher.py` + سرویس‌های systemd | repeatable jobs در BullMQ | |

---

## ۴.۱ رشد پلتفرم — چه چیزی در `packages/core` می‌نشیند، نه در app

> **اصل حاکم:** هر قابلیتی که مفهوم دامنهٔ کالاپیکس (بارکد، `store_product`، اسنپ، ووکوباکس) در آن نیست و app دومی می‌تواند مصرفش کند، **در بستهٔ هسته نوشته می‌شود، نه در `services/kalapix-api`**. مهاجرت کالاپیکس فرصت رشد پلتفرم است، نه فقط افزودن یک app.

### معیار سه‌گانه (هر سه باید برقرار باشد)

1. **آزاد از دامنه** — هیچ مفهوم مختص کالاپیکس در امضای عمومی‌اش نیست.
2. **مصرف‌کنندهٔ دوم قابل نام‌بردن** — بتوانید بگویید کدام app بعدی از آن استفاده می‌کند.
3. **جای دیگری تکراری نشده باشد** — یا اگر شده، همین‌جا یکی‌شان می‌کنیم.

اگر فقط دو تا از سه برقرار است، **در app بماند** تا مصرف‌کنندهٔ دوم واقعاً پیدا شود. انتزاع زودرس بدتر از تکرار است.

### بسته‌های هدف

| بسته | وضعیت فعلی | محتوا | مصرف‌کنندهٔ دوم | فاز |
|---|---|---|---|---|
| `@atlas/nestjs` | ✅ **وجود دارد ولی خالی است** — کامنت داخلش دقیقاً همین را وعده داده: «StructuredLoggerService, RateLimitMiddleware, HealthCheckBase» | ارتقای `structured-logger.service.ts` و `rate-limit.middleware.ts` از `services/ai-print-api/src/common/` | همهٔ سرویس‌ها | ۰ |
| `@atlas/crypto` | 🆕 استخراج | AES-256-GCM at-rest با پیشوند `encv1:` — کد کاملش در `provider-key-encryption.service.ts` هست، فقط نام env var هاردکد است (`AIPP_ENCRYPTION_KEY`) | ai-print-api؛ کالاپیکس برای `wc_secret`/`wp_app_password` | ۰ |
| `@atlas/persian-text` | 🆕 استخراج | `normalize-persian.ts` از `@atlas/excel-import` بیرون کشیده شود + نرمال‌سازی بارکد + شباهت فازی + `clean_category_name` | excel-import، etebar، vakil-yar، mizban | ۱ |
| `@atlas/jobs` | 🆕 | کارخانهٔ صف BullMQ، dead-letter، backoff، گزارش پیشرفت، لغو | ai-print-api (در فاز ۸ روی آن مهاجرت کند) | ۰ |
| `@atlas/images` | 🆕 | resize / WebP / thumbnail با `sharp`، هش SHA-256، هش ادراکی، تشخیص تکراری | هر app با آپلود تصویر | ۲ و ۶ |
| `@atlas/woocommerce` | 🆕 | کلاینت WC REST v3، آپلود مدیای WP، `settings/*`، ترم‌ها (`product_cat` / `product_brand`) | aatilis-panel (پنل میزبانی وردپرس)، ai-print | ۵ |
| `@atlas/scraper` | 🆕 | هارنس Playwright، انبارهٔ session/cookie، retry/backoff، محدودسازی نرخ | هر app نیازمند واکشی خارجی | ۷ |
| `@atlas/excel-import` | ✅ موجود | **افزودن** `COLUMN_ALIASES` فارسی/انگلیسی کالاپیکس — نه ساختن موازی | — | ۶ |
| `@atlas/s3` | ✅ موجود | فقط مصرف | — | ۲ |

### آنچه عمداً در app می‌ماند

| قابلیت | چرا هسته نیست |
|---|---|
| زیرسیستم تاکسونومی (بخش ۵.۲) | معیار ۲ برقرار نیست — مصرف‌کنندهٔ دومی هنوز وجود ندارد. وقتی app دیگری تاکسونومی به ووکامرس push کرد، آن‌وقت به `@atlas/taxonomy` ارتقا یابد |
| fetcherهای مختص سایت (اسنپ، دیجی‌کالا، برتینا، ووکوباکس) | کاملاً دامنه‌ای — فقط هارنسشان (`@atlas/scraper`) عمومی است |
| `sku_bridge`، `matcher`، `sync_engine` | مفاهیم بارکد/محصول فروشگاهی در امضایشان است |
| گزارش‌ها و خروجی‌های کالاپیکس | مختص همین دامنه |

### قاعدهٔ ترتیب — پلتفرم رشد کند بدون بی‌ثبات شدن

`services/ai-print-api` یک سرویس **در حال کار** است. استخراج کد از آن ریسک دارد. پس:

> **بستهٔ جدید ابتدا برای کالاپیکس نوشته و اثبات می‌شود؛ مهاجرت `ai-print-api` روی آن در فاز ۸ انجام می‌شود، نه زودتر.**

استثنا: `@atlas/nestjs` و `@atlas/crypto` که کدشان از قبل نوشته و آزموده شده و فقط جابه‌جا می‌شوند — این دو در فاز ۰ با شرط «`pnpm --filter @atlas/ai-print-api test` سبز بماند» انجام می‌شوند.

---

## ۵.۱ ممیزی پوشش feature (چک‌لیست تحویل)

> نگاشت ماژول‌به‌ماژول بخش ۵ **کافی نیست** — یک ماژول می‌تواند منتقل شود ولی نصف رفتارهایش جا بماند.
> این چک‌لیست سطح واقعی feature است و معیار «تمام‌شده» محسوب می‌شود.
> **این جدول باید با هر feature جدیدی که به کالاپیکس اضافه می‌شود به‌روز شود.**

### ۲۷ فرمان CLI

| فرمان | فاز | فرمان | فاز |
|---|---|---|---|
| `init` | ۱ | `sku-bridge` | ۶ |
| `run` (pipeline کامل) | ۶ | `export-images` | ۶ |
| `scan` | ۶ | `fetch-images` | ۷ |
| `scan-folder` | ۶ | `ingest-google` | ۷ |
| `ingest` | ۶ | `verify-images` | ۴ |
| `process` | ۶ | `sync` | ۵ |
| `deduplicate` | ۶ | `sync-status` | ۵ |
| `match` | ۶ | `pre-check` | ۵ |
| `optimize` | ۶ | `dashboard` | ۳ |
| `report` | ۶ | `db-repair` | ۱ (→ migration) |
| `site-add` | ۳ | `build-category-tree` | ۵.۲ |
| `site-list` | ۳ | `wp-sync` (v1 compat) | — بررسی حذف |
| `site-test` | ۳ | | |
| `set-placeholder` (شامل `--site all`) | ۵ | | |

### ۳۸ endpoint داشبورد

| مسیر | فاز | مسیر | فاز |
|---|---|---|---|
| `GET /api/data` | ۳ | `POST /api/google/candidates/approve` | ۴ |
| `GET /api/sites` , `/api/sites/{id}` | ۳ | `POST .../reject` , `.../revoke` | ۴ |
| `GET /api/images/unverified` | ۳ | `POST .../clear-rejected` | ۴ |
| `GET /api/image/{id}` , `/api/image/path` | ۳ | `POST /api/sites/{id}/test` | ۳ |
| `GET /api/log/{...}` | ۳ | `POST /api/test-connection` | ۳ |
| `GET /api/job/{id}` | ۳ | `POST /api/sites/{id}/placeholder` (multipart) | ۵ |
| `GET /api/sync-state/{...}` | ۳ | `POST /api/sites/{id}/import` (اکسل فروشگاه) | ۶ |
| `GET /api/snapp/stats` | ۳ | `POST /api/images/fetch-url` , `/api/fetch-url-img` | ۷ |
| `GET /api/snapp/matches/pending` | ۳ | `POST /api/images/{id}/verify` , `.../replace` | ۴ |
| `GET /api/google/candidates` (+`/list`,`/approved`) | ۳ | `POST /api/snapp/match/confirm` , `.../reject` | ۴ |
| | | `POST /api/snapp/search-import` | ۷ |
| | | `POST /api/sync/{...}` , `.../outdated` | ۵ |
| | | `POST .../reset-timeouts` , `.../pre-check` | ۵ |
| | | `POST /api/job/{id}/cancel` | ۳ |
| | | `POST /api/issues/{id}/resolve` | ۴ |
| | | `POST /api/google/repair-wecobox` | ۱ (→ migration) |
| | | `POST /api/google/repair-wecobox-sync` | ۱ (→ migration) |
| | | `POST /api/google/repair-sync-status` | ۱ (→ migration) |

> سه endpoint `repair-*` کد یک‌بارمصرف تعمیر داده هستند — در پورت **بازتولید نمی‌شوند**؛ اثرشان در migration فاز ۱ اعمال می‌شود.

### ۱۶ جدول — همه در فاز ۱

`sites`, `products`, `images`, `matches`, `store_products`, `sync_status`, `issues`, `operation_log`, `sku_map`, `snapp_products`, `snapp_matches`, `image_candidates`, `category_tree`, `category_map`, `processing_state`, `wp_sync_log`

---

## ۵.۲ زیرسیستم تاکسونومی — دسته‌بندی، برند، و بعدی‌ها

### وضعیت فعلی (کار در جریان، هنوز commit نشده)

`DB_VERSION` در working tree از ۵ به ۸ رفته است. تغییرات uncommitted:

| فایل | تغییر |
|---|---|
| `kalapix/category_tree.py` 🆕 | ۱۹۰ خط — ایمپورت تاکسونومی از ووکوباکس |
| `kalapix/placeholder_manager.py` 🆕 | ۸۵ خط |
| `kalapix/assets/placeholder.png` 🆕 | asset باینری |
| `database.py` | +۱۶۹ — جداول `category_tree`/`category_map`، `CategoryTreeRepo`، `CategoryMapRepo`، `SiteRepo.set_placeholder`، migration v6/v7/v8 |
| `wc_api.py` | +۵۲ — `get_categories`، `create_category`، `_post`، `set_placeholder_image` |
| `wp_api.py` | +۶ — رفع باگ latin-1 در هدر `X-WP-Title` |
| `__main__.py` | +۷۳ — `build-category-tree`، `set-placeholder` |
| `api.py` / `ui.py` | +۵۲ — آپلود placeholder |

### چرا «یک ردیف در جدول نگاشت» کافی نبود

دستهٔ `category_tree.py` فقط یک CRUD نیست؛ چند رفتار مستقل دارد که هرکدام جای متفاوتی در فازبندی می‌نشینند:

| رفتار | ماهیت | فاز درست |
|---|---|---|
| خواندن `product_cat-sitemap.xml` ووکوباکس + دریافت موازی عنوان ۱۷۷ صفحه | **اسکرپر** | ۷ (worker) |
| `clean_category_name()` — حذف ایموجی + ۲۵ عبارت تبلیغاتی از عنوان | **هیوریستیک متن فارسی** | ۶ + **golden test** |
| `raw_title` + `reclean_category_names()` — پاک‌سازی مجدد بدون fetch دوباره | الگوی خوب، حفظ شود | ۶ |
| `SLUG_OVERRIDES`, `CUSTOM_TOP_LEVEL`, `OXYGEN_CATEGORY_MAP` | **پیکربندی هاردکد در پایتون** | ۵.۲ — باید **داده** شود |
| `map_site_categories()` — دستهٔ WC → نود داخلی | منطق نگاشت | ۵ |
| `wc.create_category()` | نوشته شده ولی **هنوز به جایی وصل نیست** | ۵ |

**مهم‌ترین تصمیم معماری اینجا:** `OXYGEN_CATEGORY_MAP` یک dict هاردکد پایتونی است که دسته‌های یک فروشگاه خاص (اکسیژن) را نگاشت می‌کند. اگر عیناً پورت شود، افزودن هر فروشگاه جدید نیاز به تغییر کد و دیپلوی دارد. در پورت، این نگاشت باید **ردیف در `category_map` با قابلیت ویرایش از UI** باشد، و `OXYGEN_CATEGORY_MAP` فقط به‌عنوان seed اولیهٔ همان جدول استفاده شود. همین برای `SLUG_OVERRIDES` و `CUSTOM_TOP_LEVEL` هم صدق می‌کند.

### برندها — و اینکه چرا باید هم‌اکنون در طراحی دیده شوند

وضعیت دادهٔ فعلی برند (اندازه‌گیری‌شده):

```
products.brand         : 1,242 ردیف ناتهی — 250 مقدار یکتا
products.snapp_brand   : 1,242 ردیف ناتهی — 250 مقدار یکتا  (کاملاً یکسان با brand)
snapp_products.brand_title : 398 مقدار یکتا
```

یعنی برند در حال حاضر فقط **متن آزاد backfill‌شده از اسنپ** است — نه جدولی دارد، نه نرمال‌سازی، نه نگاشت به ووکامرس.

**برند دقیقاً همان شکل دسته‌بندی را دارد:** یک فهرست/درخت مرجع + نگاشت به ترم ووکامرسِ هر سایت + push به سایت + انتساب به محصول. در ووکامرس هم هر دو taxonomy هستند (`product_cat` و `product_brand`).

**پیشنهاد:** به‌جای ساختن `brand_tree`/`brand_map` موازی با `category_tree`/`category_map`، در پورت **یک زیرسیستم تاکسونومی عمومی** ساخته شود:

```
taxonomy_term   (id, kind, parent_id, name_fa, raw_title, slug, full_path,
                 level, source, source_url, tenant_id)
taxonomy_map    (id, site_id, kind, wc_term_id, wc_term_name, taxonomy_term_id)
product_term    (product_id, taxonomy_term_id)          # انتساب چندبه‌چند
```

با `kind ∈ {category, brand, ...}`. آنگاه:
- `category_tree` → `taxonomy_term where kind='category'`
- `category_map` → `taxonomy_map where kind='category'`
- برند بدون نوشتن هیچ جدول یا سرویس جدیدی اضافه می‌شود — فقط `kind='brand'` و یک adapter برای taxonomy مقصد در ووکامرس
- هر تاکسونومی بعدی (ویژگی محصول، تأمین‌کننده، …) هم همین‌طور

هزینهٔ این تعمیم در فاز ۱ تقریباً صفر است؛ اگر بعداً انجام شود، یک مهاجرت دادهٔ دردناک است.

### 🔒 تصمیم: برندها فقط در اطلس ساخته می‌شوند

برند **هرگز در کالاپیکس پایتون نوشته نمی‌شود**. این یعنی `taxonomy_term`/`taxonomy_map` دیگر «پیشنهاد خوب» نیست — **الزام فاز ۱** است، چون اولین مصرف‌کنندهٔ واقعی‌اش برند است.

کار برند در یک فاز واحد جمع نمی‌شود؛ به وابستگی‌هایش تقسیم می‌شود:

| تکه | فاز | وابستگی |
|---|---|---|
| مدل `taxonomy_term`/`taxonomy_map`/`product_term` با `kind` | **۱** | — |
| مهاجرت `category_tree`→`kind='category'` (تبدیل، نه کپی) | **۱** | بالا |
| اسکریپت نرمال‌سازی ۲۵۰ برند متن‌آزاد → نود `kind='brand'` | **۱** | بالا |
| UI مدیریت برند + انتساب به محصول | **۳–۴** | API خواندنی/نوشتنی |
| push برند به ووکامرس (`product_brand`) | **۵** | بستهٔ `@atlas/woocommerce` |
| غنی‌سازی برند از اسنپ (`snapp_products.brand_title`، ۳۹۸ مقدار) | **۷** | worker |

یعنی «بعد از فاز ۱» به‌معنای شروع کار برند است، نه تمام‌شدنش — برند کامل در پایان فاز ۵ به دست می‌آید.

### 🔒 تصمیم: دسته‌بندی در پایتون تمام می‌شود

کار دسته‌بندی تا انتها در کالاپیکس ادامه می‌یابد و بعد **پورت** می‌شود، نه بازسازی. دو تعهد در مقابل:

1. با هر تکهٔ جدید دسته‌بندی، چک‌لیست ۵.۱ و همین بخش ۵.۲ همان موقع به‌روز می‌شوند.
2. قاعدهٔ «port-shaped» بخش ۵.۳ رعایت شود — به‌ویژه `OXYGEN_CATEGORY_MAP` هرچه بزرگ‌تر شود، پورتش گران‌تر می‌شود. اگر فروشگاه دومی اضافه شد، همان‌جا در پایتون به جدول منتقلش کنید.

⚠️ چون برند در اطلس و دسته در پایتون ساخته می‌شود، **فاز ۱ باید هر دو را هم‌زمان بشناسد**: اسکیمای عمومی `taxonomy_term` از روز اول، و اسکریپت مهاجرت که `category_tree` پایتونی را به آن تبدیل می‌کند. اگر `category_tree` بعد از نوشتن اسکریپت مهاجرت باز هم تغییر کرد، اسکریپت باید به‌روز شود — این تنها نقطهٔ اتصال شکنندهٔ بین دو مسیر است.

### شکاف‌های feature که هنوز در **هیچ‌کدام** از دو سیستم ساخته نشده‌اند

اینها را پلن نمی‌تواند «منتقل» کند چون هنوز وجود ندارند — ولی طراحی فاز ۱ باید جا برایشان باز بگذارد:

- انتساب محصول به نود تاکسونومی (جدول `product_term` بالا) — الان `products.category` فقط متن آزاد است (۱۲۲ مقدار یکتا)
- **push** تاکسونومی به ووکامرس (`create_category` نوشته شده ولی صدا زده نمی‌شود)
- همگام‌سازی دسته/برندِ محصول همراه با تصویر در `sync_engine`
- نرمال‌سازی برند (۲۵۰ رشتهٔ آزاد → فهرست مرجع)

---

## ۵.۳ مدیریت «هدف متحرک»

پلن اولیه روی snapshot ۱۴۰۵/۰۵/۲۹ نوشته شد و feature دسته‌بندی **بعد از آن** اضافه شد و در نگاشت اولیه کم‌برآورد شده بود. برندها هم در راهند. این الگو تکرار می‌شود، پس قاعده لازم است:

**قاعدهٔ ۱ — چک‌لیست بخش ۵.۱ منبع حقیقت است.** هر feature جدیدی که به کالاپیکس اضافه می‌شود، همان روز یک ردیف در آن جدول می‌گیرد (فرمان CLI / endpoint / جدول). پلن prose به‌روز نمی‌ماند؛ چک‌لیست می‌ماند.

**قاعدهٔ ۲ — برای هر feature جدید، قبل از نوشتن، تصمیم بگیرید کجا ساخته شود:**

| شرایط | کجا ساخته شود |
|---|---|
| فوری لازم است و فاز ۱ هنوز تمام نشده | کالاپیکس پایتون — ولی **port-shaped** (پایین) |
| فوری نیست، یا فاز ۳ رد شده | مستقیم در اطلس — دوباره‌کاری صفر |

**«port-shaped» یعنی:** پیکربندی به‌جای هاردکد در dict پایتونی، در جدول DB برود؛ UI جدیدی به `ui.py` اضافه نشود (چون دور ریخته می‌شود)؛ منطق در ماژول مستقل بماند نه داخل `api.py`.

**قاعدهٔ ۳ — نقطهٔ انجماد.** از شروع فاز ۵ به بعد، کالاپیکس پایتون فقط bugfix می‌پذیرد، نه feature. در غیر این‌صورت فاز ۵ تا ۷ هیچ‌وقت به پایان نمی‌رسند.

**قاعدهٔ ۴ — بدهی فنی ثبت‌شده را دوباره منتقل نکنید.** `docs/TODO.md` کالاپیکس ۲۰ مورد بدهی فنی دارد که چند تای‌شان با خودِ مهاجرت حل می‌شوند و نباید در TS بازتولید شوند:

| مورد TODO | وضعیت در پورت |
|---|---|
| ۶ — `image_dispatcher.py` ۱۸۰۰ خطی است | با تقسیم به fetcherها در فاز ۷ حل می‌شود |
| ۷ — همهٔ Repoها در یک فایل | با ماژول‌های Nest حل می‌شود |
| ۸ — HTML داخل پایتون | با `apps/kalapix` حل می‌شود |
| ۹ — watcher تک‌نمونه‌ای (lock file) | با BullMQ حل می‌شود |
| ۱۰ — هیچ تستی وجود ندارد | فاز ۶ (golden test) اولین تست‌های واقعی را می‌آورد |
| ۱۶ — cache برای فراخوانی‌های API | Redis از قبل هست |
| ۱۷ — نبود FK constraint (SQLite) | Prisma اجباری می‌کند |
| ۱۹ — پشتیبانی CDN/S3 | فاز ۲ |
| ۲۰ — داشبورد بدون احراز هویت | `@atlas/auth` در فاز ۰ |
| ۱۱ — `digikala_fetcher` غیرفعال است | تصمیم بگیرید: فعال شود یا منتقل نشود |
| ۱۳ — `dashboard.py` بلااستفاده | منتقل نمی‌شود |
| ۱۸ — آپلود تکراری تصویر بین سایت‌ها | با کلید `wp_media_id` در فاز ۵ حل شود |

---

## ۶. پاک‌سازی اسکیما هنگام مهاجرت

دیتابیس فعلی از migrationهای دستی (DB_VERSION=7) ستون‌های تکراری انباشته که **نباید** عیناً به Prisma منتقل شوند:

| جدول | مشکل | تصمیم |
|---|---|---|
| `images` | سه ستون هش: `md5_hash`, `sha256_hash`, `file_hash` | نگه‌داشتن `sha256` + `perceptualHash`؛ بقیه حذف |
| `matches` | هم `match_method` هم `method` | یکی بماند (بررسی کدام پرشده است) |
| `issues` | هم `related_barcode`/`barcode` و هم `data`/`details` | ادغام |
| `products` | هم `version` هم `source_version` | ادغام |
| `sites` | `wc_secret` / `wp_app_password` به‌صورت plaintext | رمزنگاری با کلید اطلس یا انتقال به secret store |
| `images.filepath` | مسیر مطلق هاست (نیازمند `_remap_image_path`) | حذف پس از انتقال به MinIO؛ جایگزین `storageKey` |
| `products.category` / `brand` | متن آزاد (۱۲۲ و ۲۵۰ مقدار یکتا) | حفظ به‌عنوان `rawCategory`/`rawBrand` + FK به `taxonomy_term` (بخش ۵.۲) |
| `products.snapp_brand` | کاملاً یکسان با `brand` | یکی حذف شود |
| `category_tree` / `category_map` | ساختار مختص دسته | تعمیم به `taxonomy_term`/`taxonomy_map` با `kind` |

**آماده‌سازی چندمستاجری:** فیلد `tenantId String @default("default")` روی `sites`، `products`، `images`، `sku_map` — با ایندکس مرکب. بقیهٔ جداول از طریق FK به این‌ها می‌رسند.

---

## ۷. فازها

هر فاز یک واحد قابل تحویل و قابل اعتبارسنجی است. **سیستم پایتون تا پایان فاز ۷ زنده می‌ماند.**

### فاز ۰ — اسکلت + سه بستهٔ هسته ✅ تکمیل‌شده `1405/05/30` — commit `43ffe5b2`

**بخش پلتفرم (اول انجام شود):**
- پرکردن `@atlas/nestjs` با ارتقای `StructuredLoggerService` و `RateLimitMiddleware` از `services/ai-print-api/src/common/` — ai-print-api از بسته import کند.
- ساخت `@atlas/crypto` از `provider-key-encryption.service.ts` با نام env var قابل تنظیم (به‌جای `AIPP_ENCRYPTION_KEY` هاردکد).
- ساخت `@atlas/jobs` — کارخانهٔ صف BullMQ + DLQ + backoff + پیشرفت + لغو، بدون هیچ مدل Prisma خاصی.
- ⚠️ `pnpm --filter @atlas/ai-print-api test` باید بعد از این دو ارتقا سبز بماند.

**بخش کالاپیکس:**
- ساخت `services/kalapix-api` با کپی ساختار `ai-print-api` (Nest، health، config loader، Prisma service با driver adapter).
- ساخت `apps/kalapix` با اسکلت Metronic + `@atlas/auth`.
- `packages/core/database/prisma/kalapix/schema.prisma` (خالی) + `prisma.config.kalapix.ts` — طبق قرارداد Prisma 7 اطلس: بدون `url` در datasource، با fallback امن در config.
- افزودن `kalapix_db` و باکت `kalapix-images` به `docker-compose.dev.yml`؛ سرویس‌های `kalapix`, `kalapix-api`, `kalapix-worker`.
- افزودن `dev:kalapix` و `dev:kalapix-api` به `package.json` ریشه.
- ⚠️ `@atlas/database` را از همان ابتدا به‌عنوان `workspace:*` در `package.json` هر دو اضافه کنید — طبق هشدار AGENTS.md، `turbo prune` فقط dependencyهای واقعی را می‌بیند نه path aliasهای tsconfig.

**پذیرش:** `pnpm dev:kalapix-api` سالم بالا می‌آید، `pnpm typecheck` و `pnpm lint` تمیز، تست‌های ai-print-api سبز، `pnpm install` تعداد پروژه‌ها را ۲۷ → ۳۳ نشان می‌دهد (۳ بستهٔ هسته + api + worker + app).

### فاز ۱ — اسکیما + مهاجرت داده + پایهٔ تاکسونومی ✅ تکمیل‌شده `1405/05/30` — commit `aef16dc8`

- **بستهٔ هسته:** استخراج `@atlas/persian-text` — `normalize-persian.ts` از `@atlas/excel-import` بیرون کشیده شود و excel-import به آن وابسته شود (نه کپی موازی). افزودن نرمال‌سازی بارکد و شباهت فازی.
- مدل‌سازی ۱۶ جدول در Prisma با پاک‌سازی‌های بخش ۶.
- **اسکیمای عمومی `taxonomy_term` / `taxonomy_map` / `product_term` (بخش ۵.۲) — الزامی، نه اختیاری.**
- اسکریپت `services/kalapix-api/scripts/migrate-from-sqlite.ts` با `better-sqlite3` → درج دسته‌ای در Postgres با حفظ IDها (برای اینکه FKها و ارجاعات بیرونی نشکنند).
- **تبدیل** (نه کپی) `category_tree`/`category_map` → `taxonomy_term`/`taxonomy_map` با `kind='category'`.
- اسکریپت نرمال‌سازی ۲۵۰ برند متن‌آزاد `products.brand` → نودهای `kind='brand'` + پرکردن `product_term`.
- اسکریپت `verify-migration.ts`: مقایسهٔ تعداد ردیف هر جدول + چند کوئری تجمیعی نمونه بین SQLite و Postgres.

**پذیرش:** تعداد ردیف‌ها دقیقاً برابر؛ ۱۰ کوئری آماری (تعداد تصاویر verified، تعداد sync پندینگ، توزیع `status` کاندیداها و…) در هر دو یکسان؛ تعداد نودهای `kind='category'` برابر با `category_tree` مبدأ.

⚠️ دسته‌بندی در پایتون هنوز در حال توسعه است — اسکریپت تبدیل بالا باید تا لحظهٔ اجرا با آخرین شکل `category_tree` هم‌گام بماند.

### فاز ۲ — انتقال تصاویر به MinIO ✅ تکمیل‌شده `1405/06/01`

#### آنچه ساخته شد

- **بستهٔ هسته `@atlas/images`** — `packages/core/images/`:
  - `hashFileSha256(path)` — هش SHA-256 جریانی (stream-based)
  - `hashBufferSha256(buf)` — هش از Buffer در حافظه
  - `getImageDimensions(path)` — width/height با `sharp`
  - `getImageInfo(path)` — هر سه را موازی برمی‌گرداند
  - `sharp` در `allowBuilds` pnpm-workspace از قبل وجود داشت.

- **اسکریپت `upload-images-to-minio.ts`:**
  - پیمایش `images` و `image_candidates` با `WHERE filepath <> '' AND storageKey = ''`
  - cursor بر اساس `id` (نه offset) — ایمن در برابر fail جزئی
  - کلید MinIO: `{barcode}/{id}{ext}` برای images، `candidates/{barcode}/{id}{ext}` برای candidates
  - نوشتن `sha256Hash`، `width`، `height` همزمان با آپلود
  - فایل‌های ناموجود روی دیسک: `storageKey = 'MISSING'` (sentinel، از پرس‌وجوی بعدی خارج)
  - فرمت‌های ناسازگار با sharp: آپلود بدون metadata
  - Idempotent — رکوردهای آپلودشده در اجرای مجدد نادیده گرفته می‌شوند.
  - اجرا: `KALAPIX_DATABASE_URL=... pnpm --filter @atlas/kalapix-api upload:images`

- **پاک‌سازی داده مهاجرت** (همزمان با فاز ۲):

  | مشکل | اقدام |
  |------|-------|
  | ۹٬۸۵۰ محصول تکراری بارکد | dedup در `migrateProducts` — کمترین ID نگه داشته شد؛ `productIdRemap` برای FK‌ها ساخته شد |
  | ۳ match با FK نامعتبر (imageId) | filter پیش از درج |
  | ۲۴۷ محصول با کد داخلی فروشگاهی (< ۸ رقم) در catalog عمومی | حذف از `products` + ۲۳۱ match مرتبط حذف شد |
  | ۱٬۱۹۰ تصویر fetch‌شده از گوگل، بدون barcode، تأییدنشده | حذف از DB |
  | ۲۴۰ تصویر orphan با محتوای تکراری (sha256 یکسان با تصویر linked) | حذف از DB + MinIO |
  | ۵٬۴۳۱ images و ۱٬۲۴۰ candidates که فایلشون روی دیسک نیست | `storageKey = 'MISSING'` |

#### نتایج اندازه‌گیری‌شده

| جدول | کل رکورد | آپلود در MinIO | فایل گم (MISSING) |
|------|----------|----------------|-------------------|
| `images` | ۵۵٬۳۸۴ | **۴۹٬۹۵۳** | ۵٬۴۳۱ |
| `image_candidates` | ۱۹٬۸۱۷ | **۱۸٬۵۷۷** | ۱٬۲۴۰ |

#### باقی‌مانده برای فازهای بعد

- **~۳۰٬۳۰۰ تصویر orphan** — barcode دارند اما محصولی با آن barcode در `products` یا `store_products` نیست؛ احتمالاً از محصولات حذف‌شده یا wecobox. باید با **فایل‌های اکسل** مچ شوند (فاز ۶).
- **۹۸۴ تصویر verified بدون barcode** — برای بررسی دستی.
- ستون `filepath` حفظ شده (rollback ممکن).
- بکاپ‌های `kalapix_output/*.db` (~۱.۳GB) منتقل **نمی‌شوند**.

**پذیرش:** هر رکورد با `storageKey` غیرخالی و غیر `MISSING`، presigned URL معتبر دارد. اسکریپت upload:images ایمپتنت است.

### فاز ۳ — اولین برش عمودی: خواندنی
- ماژول‌های Nest: `sites`, `products`, `images`, `candidates`, `stats` — فقط GET.
- صفحات Next: داشبورد آماری، لیست محصولات، گالری تصاویر، لیست کاندیداها.
- پایتون هنوز تنها نویسنده است؛ هر دو سیستم هم‌زمان روی داده‌های خودشان.

**پذیرش:** اعداد داشبورد جدید با داشبورد پایتونی یکسان است.

### فاز ۴ — اولین نوشتن: جریان تأیید تصویر
- endpointها: approve / reject / revoke / clear-rejected کاندیدا، `mark_verified`، `mark_rejected`، و منطق `_enqueue_sync_for_barcode` (ثبت `sync_status` برای دو slot).
- تأیید/رد تطبیق اسنپ.
- endpointهای متناظر پایتون **غیرفعال** می‌شوند تا دو نویسنده هم‌زمان نداشته باشیم.

**پذیرش:** تأیید یک تصویر در UI جدید دقیقاً همان ردیف‌هایی را در `images` و `sync_status` می‌سازد که پایتون می‌ساخت (مقایسهٔ دستی روی ۵ بارکد نمونه).

### فاز ۵ — موتور همگام‌سازی ووکامرس
- **بستهٔ هسته:** ساخت `@atlas/woocommerce` — کلاینت `wc/v3` با احراز هویت key/secret، آپلود مدیای WP با application password، مدیریت placeholder.
- پورت `sync_engine.py` + `site_manager.py` + `placeholder_manager.py`.
- صف `kalapix:sync` با retry و backoff (چیزی که پیاده‌سازی فعلی ندارد).

**پذیرش:** sync روی یک سایت تست؛ خروجی روی ۲۰ محصول با اجرای پایتون روی همان محصولات مقایسه شود.

### فاز ۶ — pipeline محلی
- **بسته‌های هسته:** تکمیل `@atlas/images` (resize/WebP/thumbnail/هش ادراکی) و **افزودن** `COLUMN_ALIASES` فارسی به `@atlas/excel-import`.
- پورت `scanner`, `excel_processor`, `matcher`, `deduplicator`, `optimizer`, `sku_bridge`, `exporter`, `reporter`, `category_tree`.
- صف‌های `kalapix:ingest` و `kalapix:optimize`.
- **golden test:** جدول فعلی `matches` (۵۶٬۸۴۱ ردیف) به‌عنوان fixture ذخیره شود؛ matcher جدید روی همان ورودی اجرا و diff گزارش شود. هر اختلاف باید توضیح‌پذیر باشد.

**پذیرش:** اجرای pipeline روی یک نسخهٔ کامل (مثلاً `V07`) و تطابق ≥۹۹٪ با خروجی پایتون؛ موارد اختلاف بررسی و مستند شوند.

### فاز ۷ — worker اسکرپینگ
- **بستهٔ هسته:** ساخت `@atlas/scraper` — هارنس Playwright، انبارهٔ session/cookie، retry و محدودسازی نرخ. fetcherهای مختص سایت در worker می‌مانند.
- `services/kalapix-worker` با ایمیج پایهٔ `mcr.microsoft.com/playwright:v1.x-noble`.
- پورت `image_dispatcher` و پنج fetcher؛ selenium → Playwright.
- **کوکی‌ها:** `_load_firefox_cookies()` که الان `cookies.sqlite` هاست را mount می‌کند حذف شود؛ جایش جدول `scraper_session` (کوکی/هدر رمزنگاری‌شده) با امکان بازنشانی از UI.
- watcherهای systemd → repeatable jobs در BullMQ.
- **snapshot test:** چند صفحهٔ HTML واقعی از هر منبع ذخیره شود تا تغییر سلکتورها در آینده fail سریع بدهد.

**پذیرش:** fetch روی ۵۰ بارکد نمونه، نرخ موفقیت کمتر از پایتون نباشد.

### فاز ۸ — پروداکشن و بازنشستگی
- پارامتری‌کردن `docker/prod/Dockerfile.api` با `ARG SERVICE_NAME` (الان `@atlas/ai-print-api` هاردکد است در سه جا: `turbo prune`، `turbo run build --filter`، `pnpm deploy --filter`).
- ساخت `Dockerfile.kalapix-worker`.
- افزودن targetهای `kalapix`, `kalapix-api`, `kalapix-worker` به `docker/docker-bake.hcl` — ⚠️ طبق AGENTS.md هرگز از `--set "*.tags=..."` استفاده نشود.
- افزودن به `docker-compose.prod.yml` و push به `registry.aatilis.ir/atlas/kalapix*`.
- **رشد پلتفرم:** مهاجرت `services/ai-print-api` روی `@atlas/jobs` (حالا که کالاپیکس اثباتش کرده).
- توقف و حذف `kalapix-image-watcher.service` و `kalapix-wecobox-watcher.service`؛ آرشیو مخزن کالاپیکس (فقط خواندنی).

**پذیرش:** یک چرخهٔ کامل (fetch → approve → sync) روی پروداکشن.

---

## ۸. ریسک‌ها

| ریسک | شدت | کاهش |
|---|---|---|
| تفاوت در نرمال‌سازی/فازی‌مچینگ فارسی | **بالا** | golden test فاز ۶ روی ۵۶هزار match موجود |
| **هدف متحرک** — افزوده‌شدن feature به کالاپیکس حین مهاجرت | **بالا** | قواعد بخش ۵.۳: چک‌لیست ۵.۱ به‌روز بماند، نقطهٔ انجماد در فاز ۵ |
| `clean_category_name()` — حذف عبارات تبلیغاتی فارسی | متوسط | همان کلاس ریسک matcher — golden test روی `raw_title`های ذخیره‌شده |
| باگ latin-1 در هدر `X-WP-Title` (تازه رفع شده) | کم | در TS رفتار `undici` متفاوت است — تست جداگانه با عنوان فارسی |
| شکنندگی سلکتورهای اسکرپر | **بالا** | snapshot test فاز ۷ + آخر بودن این فاز |
| دو نویسندهٔ هم‌زمان روی داده در فازهای گذار | متوسط | در هر فاز، endpoint پایتونی معادل غیرفعال شود |
| مسیرهای مطلق هاست در DB (`_remap_image_path`) | متوسط | فاز ۲ ریشه‌اش را می‌کند |
| `Dockerfile.api` هاردکد به ai-print-api | کم | فاز ۸ |
| رمزهای ووکامرس به‌صورت plaintext در `sites` | متوسط | رمزنگاری در فاز ۱ |
| نبود کلاینت ووکامرس در اطلس (فرض اولیهٔ اشتباه) | کم | در فاز ۵ لحاظ شده |

---

## ۹. تخمین حجم کار

| فاز | حجم نسبی |
|---|---|
| ۰ — اسکلت | کوچک |
| ۱ — اسکیما + داده | متوسط |
| ۲ — MinIO | کوچک |
| ۳ — API/UI خواندنی | متوسط |
| ۴ — جریان تأیید | متوسط |
| ۵ — sync ووکامرس | **بزرگ** (شامل بستهٔ جدید) |
| ۶ — pipeline محلی | **بزرگ** |
| ۷ — اسکرپرها | **بزرگ‌ترین** (~۴٬۸۰۰ خط منطق) |
| ۸ — پروداکشن | متوسط |

اولین ارزش قابل مشاهده در پایان **فاز ۳**؛ اولین جایگزینی واقعی کارکرد در **فاز ۴**.

---

## ۱۰. آنچه منتقل نمی‌شود

- `dashboard/ui.py` — کل HTML
- `db_repair.py` و migrationهای دستی `database.py`
- `dashboard.py` (shim سازگاری)
- `kalapix_output/kalapix_backup_*.db` (۹ فایل، ~۱.۳GB)
- `.venv/`، `requirements.txt`، `Dockerfile`، `docker-compose.yml` کالاپیکس
- فایل‌های systemd
- `wordpress.py` (در صورت تأیید legacy بودن)
