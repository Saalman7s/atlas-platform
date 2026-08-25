# KalaPix — نقشه‌راه مهاجرت

> منبع حقیقت برای وضعیت فازها. هر بار که فازی کامل شد، همین‌جا به‌روز می‌شود.
> برای جزئیات هر فاز ← [`MIGRATION_PLAN.md §۷`](./MIGRATION_PLAN.md)

---

## وضعیت کلی

| فاز | عنوان | وضعیت | commit | تاریخ |
|---|---|---|---|---|
| **۰** | اسکلت + سه بستهٔ هسته | ✅ تکمیل | `43ffe5b2` | ۱۴۰۵/۰۵/۳۰ |
| **۱** | اسکیما + مهاجرت داده + پایهٔ تاکسونومی | ✅ تکمیل | `aef16dc8` | ۱۴۰۵/۰۵/۳۰ |
| **۲** | انتقال تصاویر به MinIO | ✅ تکمیل | `166d9195` | ۱۴۰۵/۰۶/۰۱ |
| **۳** | API/UI خواندنی | ✅ تکمیل | `7daeedf0` | ۱۴۰۵/۰۶/۰۱ |
| **۴** | جریان تأیید تصویر | ✅ تکمیل | `979a8289` | ۱۴۰۵/۰۶/۰۱ |
| **۵** | موتور همگام‌سازی ووکامرس | 🚧 پیاده‌سازی کامل — تست پذیرش باقی‌مانده | — | — |
| **۶** | Pipeline محلی | 🚧 پیاده‌سازی کامل — تست پذیرش (اجرای کامل روی نسخه‌ی واقعی) باقی‌مانده | — | — |
| **۷** | Worker اسکرپینگ | 🚧 پیاده‌سازی کامل — تست پذیرش (fetch زنده روی ۵۰ بارکد) باقی‌مانده | — | — |
| **۸** | پروداکشن و بازنشستگی | 🚧 پیاده‌سازی + build کامل و تأیید‌شده — push/دیپلوی/watcher-flag/بازنشستگی systemd عمداً موکول به بعد | — | — |

---

## فاز ۲ — انتقال تصاویر به MinIO ✅

`@atlas/images` + اسکریپت آپلود به باکت `kalapix-images` (کلید `{barcode}/{imageId}{ext}`) + پاکسازی داده. جزئیات در [`MIGRATION_PLAN.md`](./MIGRATION_PLAN.md).

---

## فاز ۳ — API/UI خواندنی ✅

**تحویل:**
- `services/kalapix-api`: ماژول‌های `stats`, `products`, `images`, `candidates` (+ `S3Module` برای presigned URL) — فقط GET، طبق الگوی service layer (`services/ai-print-api/src/orders/`).
- `GET /api/v1/stats` — پورت مستقیم از `_dash_data()` پایتون (`~/projects/kalapix/kalapix/dashboard/api.py`) و `SyncStatusRepo.get_summary` (`database.py`)؛ اعداد per-site sync دقیقاً با داشبورد پایتونی یکسان است (تست‌شده در ۱۴۰۵/۰۶/۰۱).
- `apps/kalapix`: چهار صفحه (`/dashboard`, `/products`, `/products/[barcode]`, `/images`, `/candidates`) با layout مشترک (کپی‌شده و تطبیق‌یافته از `apps/mizban`)، RTL، presigned MinIO thumbnails.
- پایتون همچنان تنها نویسنده است — هیچ endpoint نویسنده‌ای اضافه نشد.

**معیار پذیرش:** اعداد داشبورد جدید با `/api/data` پایتون یکسان است (per-site sync buckets دقیقاً match؛ اعداد کلی تصاویر/محصولات به‌دلیل نوشتن هم‌زمان پایتون روی SQLite زنده کمی جلوتر است — انتظار می‌رود).

---

## فاز ۴ — جریان تأیید تصویر ✅

**تحویل:**
- `services/kalapix-api`: `POST /api/v1/candidates/{approve,reject,revoke,clear-rejected}` و `GET/POST /api/v1/snapp-matches{,/confirm,/reject}` — پورت مستقیم از `image_dispatcher.approve_candidates`/`mark_all_rejected`/`revoke_approved`/`clear_rejected` و `SnappMatchRepo.confirm`/`.reject`/`confirm_and_download` (`~/projects/kalapix`).
- تأیید هر بارکد + `enqueue_sync_for_barcode` داخل یک تراکنش Prisma واحد (atomic) اجرا می‌شود.
- کاندیداهای فقط-URL (اسنپ/گوگل) در لحظه‌ی تأیید دانلود و در MinIO (`kalapix-images`) ذخیره می‌شوند.
- `apps/kalapix`: دکمه‌های تأیید/رد همه/لغو تأیید در `/candidates` + صفحه‌ی جدید `/snapp-matches`.
- پایتون هنوز غیرفعال نشده — هر دو نویسنده هم‌زمان فعال هستند تا وقتی UI جدید در تولید تأیید شود.

**معیار پذیرش:** روی ۵+ بارکد واقعی در `kalapix_db` تست شد — ردیف‌های `images`/`matches`/`sync_statuses` تولیدشده توسط endpoint جدید دقیقاً با رفتار پایتون یکسان بود؛ تأیید اسنپ تصویر واقعی را در MinIO دانلود/آپلود کرد (با fetch مستقیم presigned URL تأیید شد).

---

## فاز ۵ — موتور همگام‌سازی ووکامرس 🚧

**تحویل:**
- `packages/core/woocommerce` 🆕: کلاینت `WooCommerceClient` (`wc/v3` — products، categories، placeholder setting) و `WordPressClient` (media upload با application password، شامل رفع باگ latin-1 هدر `X-WP-Title`) — پورت از `wc_api.py`/`wp_api.py`. تست jest (۸ مورد) روی `sanitizeFilename`/`isLatin1Encodable`.
- `services/kalapix-worker`: صف `kalapix:sync` با سه نوع job —
  - `sync-site` → `fanOutSiteSync` (پورت `sync_all`) یک job `sync-product` به‌ازای هر `store_product` نیازمند sync صف می‌کند (به‌جای حلقهٔ طولانی پایتون؛ retry/backoff/concurrency حالا per-product است، نه per-site).
  - `sync-product` → `syncStoreProduct` (پورت `sync_product`): `resolveImageForProduct` تصویر را با همان اولویت پایتون پیدا می‌کند (pinned → customImage → matches تأییدشده → مستقیم روی `images`)، آپلود به WP media، `update_product_images` در WC، ثبت `sync_status`.
  - `pre-check` → `preCheckSite` (پورت `pre_check_wc_images`): صفحه‌بندی کامل محصولات WC، تطبیق با `store_products` بر اساس SKU، علامت‌گذاری `has_image`/`pending`/`not_in_wc`، به‌روزرسانی `wcProductCount`/`wcNoBarcode` روی `sites`.
  - خطای شبکه/timeout در لحظهٔ نوشتن دسته‌بندی می‌شود (`status='timeout'`) به‌جای تطبیق متن روی پیام خطا (رفتار پایتون در `reset_timeout_failures`).
- `services/kalapix-api` (`src/sites`): CRUD کامل سایت (`POST/GET/PATCH /api/v1/sites{,/:id}`)، `POST .../test` (پورت `site_manager.test_connection`)، `POST .../sync` (enqueue)، `POST .../sync/{outdated,reset-timeouts,pre-check}`، `POST .../placeholder` (multipart، پورت `placeholder_manager.set_site_placeholder_bytes`). رمزنگاری/دی‌رمزنگاری `wcSecret`/`wpAppPassword` با همان `@atlas/crypto` config در سه‌جا (migrate script، worker، api) تکرار شده — نقطهٔ توجه برای یکسان نگه‌داشتن `envKey`/`devFallback`.
- `apps/kalapix`: صفحهٔ جدید `/sites` — افزودن/ویرایش سایت (دیالوگ)، تست اتصال، دکمه‌های sync/pre-check/outdated/reset-timeouts، آپلود placeholder.
- زیرساخت: `docker-compose.dev.yml` سرویس‌های `kalapix-api`/`kalapix-worker`/`kalapix` را دائمی کرد (worker قبلاً env کامل نداشت — `KALAPIX_DATABASE_URL`/MinIO/`.prisma-engines` اضافه شد؛ پورت host فرانت‌اند از تصادم با `vakil-yar` روی `3009` به `3011` تغییر کرد و `KALAPIX_API_BASE_URL` به سرویس داخلی `kalapix-api` وصل شد).

**تست‌شده:** typecheck تمام سرویس‌ها/بسته‌ها/اپ سبز؛ `POST /sites/1/test` روی سایت واقعی (اکسیژن مارکت) پاسخ زندهٔ WooCommerce برگرداند؛ job pipeline کامل (`sync-site`→fan-out، `pre-check`) روی سایت آزمایشی از طریق worker واقعی تأیید شد؛ UI صفحهٔ `/sites` در مرورگر با داده‌های واقعی و بدون خطای console تأیید شد.

**باقی‌مانده تا ✅:** معیار پذیرش این فاز طبق `MIGRATION_PLAN.md §۷` اجرای واقعی sync روی ۲۰ محصول و مقایسه با خروجی پایتون روی همان محصولات است — این کار عمداً روی سایت پروداکشن (اکسیژن مارکت) اجرا نشد چون تصاویر واقعی WooCommerce را تغییر می‌دهد؛ نیاز به هماهنگی/مجوز صریح قبل از اجرا دارد.

---

## فاز ۶ — Pipeline محلی 🚧

**تحویل:**
- `packages/core/images` تکمیل شد: `optimizeImage` (ریسایز LANCZOS + تبدیل RGBA→RGB + JPEG کیفیت‌دار، پورت `optimizer.py`)، `toWebp`، `generateThumbnail`، و `perceptualHash`/`hammingDistance` (هش dHash ۶۴بیتی — قابلیتی که پایتون هرگز نداشت، فقط MD5 دقیق).
- `packages/core/excel-import`: جدول فارسی/انگلیسی `COLUMN_ALIASES` (پورت مستقیم `config.py`، شامل کلیدهای اضافه‌ی `price`/`created`/`modified` برای اکسل فروشگاه)، `detectColumn()` (پورت `_detect_column`)، `readExcelRowsAsObjects()` (خواندن هدر-کلید، معادل TS برای الگوی `openpyxl.iter_rows` پایتون)، و `normalizeExcelBarcode()` (پورت `normalize_barcode` — رفع artifact اعشاری pandas/اکسل).
- `services/kalapix-worker/src/ingest/`:
  - `matcher-core.ts` (تابع خالص `computeMatches`) + `matcher.ts` (`runMatcher` — پورت دقیق `match_images()` از matcher.py، شامل روش‌های بارکد/ارجاع‌اکسل/شباهت‌نام به همان ترتیب و آستانه؛ عمداً از فرمول `fuzzySimilarity` موجود در `@atlas/persian-text` استفاده نمی‌کند چون فرمول متفاوتی دارد — برای وفاداری golden test، `similarityScore` محلی دقیقاً فرمول پایتون (max از Jaccard کلمه‌ای/Containment/Bigram) را پیاده می‌کند).
  - `deduplicate.ts` — پورت `detect_duplicates()`: تصاویر تکراری دقیق بر اساس `sha256Hash`، بارکدهای تکراری (Issue)، + شناسایی near-duplicate بصری با `perceptualHash` در محدوده‌ی هر بارکد (مقایسه‌ی سراسری O(n²) روی ده‌ها هزار تصویر عملی نبود، پس به داخل گروه بارکد محدود شد).
  - `optimize.ts` — پورت `optimize_images()` به مدل per-image job: دانلود از MinIO، تولید optimized/webp/thumbnail، آپلود مجدد، نوشتن `optimizedPath`/`webpPath`/`thumbPath` (ستون‌های از پیش آماده در schema).
  - `process-excel.ts` — پورت `process_excel()` برای اکسل کاتالوگ، با `COLUMN_ALIASES` مشترک.
  - `filename-barcode.ts` — کمکی‌های خالص: `extractBarcodeFromFilename`، `normalizeFilename`، `similarityScore` (پورت‌های `normalizer.py`).
- `services/kalapix-worker/src/taxonomy/clean-category-name.ts` — فقط `clean_category_name()` از `category_tree.py` پورت شد؛ بقیه‌ی رفتارهای آن فایل (اسکرپ sitemap ووکوباکس → فاز ۷، `sync_category_tree_to_wc`/`map_site_categories` → فاز ۵) طبق `MIGRATION_PLAN.md §۵.۲` عمداً اینجا پورت نشدند. تست jest (۷ مورد) با عنوان‌های نمونه‌ی سبک ووکوباکس — چون `category_tree` هنوز در دیتابیس اطلس مهاجرت نشده (دسته‌بندی هنوز در پایتون در حال توسعه است)، مقایسه‌ی مستقیم با `raw_title`های واقعی پایتون ممکن نبود؛ وقتی مهاجرت شد این تست باید تکمیل شود.
- `services/kalapix-worker/src/main.ts`: صف‌های `kalapix:ingest` (`process-excel`, `match`) و `kalapix:optimize` (`optimize-image`, `detect-duplicates`) از حالت no-op استاب به job handler واقعی وصل شدند.
- `services/kalapix-api/src/sites/import-store-excel.ts` + endpoint جدید `POST /api/v1/sites/:id/import` (multipart) — پورت `import_store_excel()` از `site_manager.py` (نه کل `sku_bridge.py`؛ `run_mahak_import` فرمت خاص و `get_bridge_report` پورت نشدند — گپ مستند).
- اسکریپت‌های host-side در `services/kalapix-api/scripts/` (طبق همان الگوی فاز ۱/۲ — چون مسیر فایل هاست را کانتینر worker mount نمی‌کند):
  - `scan-folder.ts` — پورت `scan_folder()` از `scanner.py`؛ برخلاف پایتون مستقیم به MinIO آپلود می‌کند و از sha256 (نه MD5) استفاده می‌کند.
  - `export-sku-images.ts` — پورت `export_sku_images()` از `exporter.py`؛ از MinIO دانلود می‌کند نه دیسک.
  - `generate-reports.ts` — پورت `generate_all_reports()` از `reporter.py` (CSV تمیز، بدون‌تصویر، تصاویر‌اضافی، تکراری‌ها، ووکامرس CSV، issues JSON، خلاصه‌ی متنی).
  - `golden-test-matcher.ts` — golden test زیر.

**golden test matcher (طبق معیار پذیرش پلن، بخش ۸ — ریسک بالا):**
- روش: جدول موجود `matches` (تولیدشده توسط matcher.py پایتون در طول عمر پروژه) به‌عنوان fixture در نظر گرفته شد؛ `computeMatches` جدید روی همان products/images زنده‌ی `kalapix_db` اجرا (بدون نوشتن چیزی) و با ردیف‌های موجود مقایسه شد — کاملاً read-only، بدون دست‌زدن به هیچ سایت/ووکامرس. جدول `matches` علاوه بر matcher.py حاوی ردیف‌های زیرسیستم‌های دیگر هم هست (`google`=۳۱۶۴، `snapp`=۹۳۵، `wecobox`=۶۶۰، `local`=۱۰۴، …) که هرگز کار matcher.py نبوده‌اند (تأیید کاندیدای گوگل/اسنپ، فاز ۴/۷) — این‌ها از مقایسه کنار گذاشته شدند.
- **عملکرد:** اجرای اولیه‌ی golden test روی ~۲۲هزار محصول × ~۵۰هزار نام‌فایل بیش از ۲۰ دقیقه بدون نتیجه اجرا شد (بازمحاسبه‌ی تکراری normalize/bigram برای هر جفت). با دو بهینه‌سازی درست‌محور (نه رفتاری) در `matcher-core.ts` — cache کردن امضای هر نام‌فایل/محصول به‌جای بازمحاسبه، و یک کران بالای ریاضی اثبات‌شده (`upperBoundScore`) برای رد سریع جفت‌های آشکارا نامرتبط بدون محاسبه‌ی intersection/union — زمان اجرا به کمتر از دو دقیقه رسید؛ خروجی برای هر جفت دقیقاً یکسان با نسخه‌ی بدون بهینه‌سازی است (تست jest جداگانه این را قفل می‌کند).
- **نتیجه (روی matcher.py-تولیدشده‌ها، ۳۱٬۴۷۲ ردیف):**

  | روش | تعداد پایتون | بازتولیدشده در TS | نرخ |
  |---|---|---|---|
  | `barcode` | ۱۶٬۲۰۶ | ۱۶٬۰۶۲ | **۹۹.۱۱٪** |
  | `excel_ref` | ۱۳٬۲۲۸ | ۰ | **۰٪** — توضیح‌پذیر، پایین ببینید |
  | `similarity:*` | ۲٬۰۳۸ | ۱٬۵۵۳ | **۷۶.۲۴٪** |

- **توضیح `excel_ref`=۰٪ (علت اصلی فاصله تا ۹۹٪ هدف پلن):** بررسی چند جفت «فقط در پایتون» نشان داد `images.filepath` فعلی به مسیرهایی مثل `.../media/originals/{barcode}_{slot}.ext` اشاره می‌کند — یعنی رکوردهای فعلی جدول `images` از یک اسکن *بعدی* روی خروجی استانداردشده‌ی `optimizer.py` می‌آیند، نه از فایل‌های خام اصلی که matcher.py وقتی matches تاریخی را تولید کرد می‌دید (مثلاً `raw_data.image_refs=["1472996382.jpg"]` ولی نام فایل فعلی `1472996382_1.jpg` است). یعنی fixture (`matches`) و ورودی فعلی (`images`) از دو نقطه‌ی زمانی متفاوت در تکامل چندباره‌ی پایپلاین پایتون هستند — این محدودیت خودِ داده است، نه اختلاف رفتار الگوریتم. منطق TS با ورودی مصنوعی (تست jest `matcher-core.spec.ts`) رفتار درست ref-lookup را نشان می‌دهد؛ مشکل فقط زمانی رخ می‌دهد که تاریخچه‌ی نام‌گذاری فایل عوض شده باشد.
- **توضیح `barcode`≈۹۹٪:** فاصله‌ی کوچک (۱۴۴ ردیف) قابل انتظار است — تصاویری که از زمان تولید match تاریخی، بعداً isDuplicate شده‌اند (پرس‌وجوی TS آن‌ها را از images حذف می‌کند، دقیقاً مثل `WHERE is_duplicate=0` پایتون) از این محاسبه‌ی مجدد بیرون می‌مانند.
- **تنها گروهی که واقعاً به بازبینی نیاز دارد:** `similarity:*` (۷۶٪) — بخشی از همان اثر جابه‌جایی نام‌فایل excel_ref را هم اینجا دارد (nameIndex کوچک‌تر/متفاوت از زمان اجرای اصلی)؛ تحلیل دقیق‌تر ردیف‌به‌ردیف انجام نشد.

**باقی‌مانده تا ✅:**
- معیار پذیرش رسمی پلن (اجرای کامل pipeline روی یک نسخه‌ی واقعی مثل V07 و مقایسه‌ی ≥۹۹٪ با خروجی پایتون) اجرا **نشد** — این نیاز به دسترسی به دیتاست تصاویر خام V07 (نه خروجی already-optimized) دارد که خارج از این نشست است؛ عدد ۹۹٪ فعلاً فقط برای روش `barcode` (غالب‌ترین روش، ۵۱٪ از matches) واقعاً محقق شده، نه برای `excel_ref`.
- `run_mahak_import` (فرمت خاص محک) و `get_bridge_report` از `sku_bridge.py` پورت نشدند.
- تست jest برای `clean_category_name` روی داده‌ی نمونه است، نه `raw_title` واقعی (چون `category_tree` هنوز مهاجرت نشده).
- **`@atlas/images` هنوز `main`/`types` مستقیم به `src/index.ts` دارد (بدون build)** — فعلاً چون تک‌فایلی است (بدون import نسبی) در `node dist/main.js` مشکلی ایجاد نمی‌کند، اما همان کلاس باگ زیر را در اولین فایل دومش تکرار می‌کند؛ اگر فاز بعد فایل جدیدی به آن اضافه کرد، باید همین build/dist اضافه شود.

**باگ بسته‌بندی واقعی که این فاز کشف و رفع کرد:** `@atlas/persian-text` و `@atlas/excel-import` قبلاً `main`/`types` مستقیم به `src/index.ts` (چندفایلی، بدون build) داشتند. این زیر tsx/webpack (اسکریپت‌های migrate، اپ‌های Next) کار می‌کرد، ولی در dev-container واقعی kalapix-worker/kalapix-api (`node dist/main.js`، بدون هیچ TS-loader) با `ERR_MODULE_NOT_FOUND` کرش می‌کرد چون Node پسوند `.ts` را در importهای نسبی (`export * from './types'`) حل نمی‌کند — تا این فاز هیچ سرویسی این دو بسته را در runtime واقعی import نمی‌کرد، پس بروز نکرده بود. هر دو بسته حالا build واقعی (`tsc` → `dist/`) دارند، هم‌شکل با `@atlas/woocommerce`/`@atlas/crypto`. تأیید: با restart واقعی `kalapix-worker`/`kalapix-api`، یک job واقعی `optimize-image` (دانلود از MinIO → ریسایز/WebP/thumbnail → آپلود → نوشتن `perceptualHash`) و یک import واقعی اکسل فروشگاه از طریق `POST /sites/1/import` هر دو end-to-end روی داده‌ی زنده اجرا و صحت‌سنجی شدند (و بعد پاک‌سازی شدند).

---

## فاز ۷ — Worker اسکرپینگ 🚧

**تحویل:**
- **بستهٔ هسته `@atlas/scraper`** — `packages/core/scraper/`: هارنس Playwright (`withPage`، مرورگر chromium مشترک، UA/headers پیش‌فرض هم‌شکل با پایتون)، `SessionStore` (کوکی/هدر رمزنگاری‌شده با `@atlas/crypto`، پشت یک `ScraperSessionRepo` تزریقی — بدون وابستگی مستقیم به Prisma تا بسته کاملاً دامنه‌آزاد بماند)، `withRetry`/`sleep`، و `RateLimiter` (محدودساز per-domain). کاملاً بدون مفهوم بارکد/کالاپیکس در امضای عمومی — طبق معیار سه‌گانهٔ بخش ۴.۱.
- **مدل `ScraperSession`** در schema.prisma کالاپیکس — جایگزین `_load_firefox_cookies()` که `cookies.sqlite` هاست را mount می‌کرد؛ ستون `cookiesEnc` با پیشوند `encv1:` (همان الگوی `Site.wcSecret`).
- **`services/kalapix-worker/src/dispatcher/`** — پورت `image_dispatcher.py` (بخش fetch pipeline؛ `approve_candidates`/`mark_verified`/`mark_rejected` قبلاً در فاز ۴ پورت شده بودند و `repair_*` طبق تصمیم قبلی پورت نمی‌شوند): `dispatcher-core.ts` (توابع خالص: `isIranianBarcode`, `isValidBarcode`, `extractImageUrls`, `extractThumbnailUrls`, `sortUrlsByPriority`, `isGood`/`isPreferred`, `detectSource` — با تست jest) + `dispatcher.ts` (ارکستراسیون ناخالص: torob مستقیم و از طریق برتینا، `buildCandidates`، `fetchByName`، `searchMulti`، و `fetchCandidatesForBarcode` که خروجی نهایی صف `kalapix:fetch` است).
- **`services/kalapix-worker/src/fetchers/`** — پنج fetcher + هارنس گوگل، همه با الگوی «هستهٔ خالص + پوستهٔ ناخالص» (مثل `matcher-core.ts`/`matcher.ts` فاز ۶):
  - `google-images.ts`/`google-images-core.ts` — پورت `playwright_fetcher.py` (فقط `search_google_images_playwright`؛ `search_digikala_playwright` مرده بود — هرگز جایی import نمی‌شد — پورت نشد).
  - `iranian.ts`/`iranian-core.ts` — پورت کامل `iranian_fetcher.py` (۸ سایت WooCommerce/PHP + rosheh.com + WC Store API)؛ کاملاً HTTP، بدون نیاز به Playwright.
  - `bertina.ts`/`bertina-core.ts` — پورت `bertina_fetcher.py`؛ Selenium→Playwright برای `_extract_images_with_selenium`.
  - `digikala.ts`/`digikala-core.ts` — پورت `digikala_fetcher.py`. **تصحیح یک برداشت اشتباه اولیه:** برخلاف تصور اولیهٔ این پلن، `_extract_digikala_images_from_page` هم از Selenium (با CDP `Network.setBlockedURLs`) استفاده می‌کرد، نه فقط HTTP+regex — پورت واقعی از Playwright (`page.route` برای بلاک دامنه‌ها + خواندن `__NEXT_DATA__`) استفاده می‌کند.
  - `snapp.ts`/`snapp-core.ts` — پورت بخش fetch/scrape/price-sync از `snapp_fetcher.py` (۱۶۵۸ خط، بزرگ‌ترین fetcher): استراتژی‌های CDN/product-id، `searchAndMatch` (امتیازدهی fuzzy نام+قیمت — تابع خالص `scoreSnappMatch` با تست jest، چون همان کلاس ریسک matcher.py فاز ۶ را دارد)، `bulkCacheWcPrices` (روی `@atlas/woocommerce` به‌جای REST خام)، `syncSnappProducts` (فراخوانی `syncStoreProduct` فاز ۵). `process_search_json`/`confirm_and_download` در کالاپیکس‌API هستند (پایین).
- **صف‌های BullMQ** در `main.ts`: `kalapix:fetch` (`fetch-barcode` → `fetchCandidatesForBarcode`؛ `fetch-missing-images` fan-out جایگزین `image_fetch_watcher.py`) و `kalapix:snapp` (`fetch-for-barcode`, `search-and-match`, `bulk-cache-prices`, `sync-snapp-products`, و `sync-snapp-products-all-sites` fan-out جایگزین `wecobox_bulk_watcher.py`).
- **`registerRepeatable`** — تابع جدید در `@atlas/jobs` (wrapper نازک روی `Queue.upsertJobScheduler` بولمکیو) — اولین repeatable job این مونوریپو. **پشت یک safety gate صریح:** در `main.ts` فقط وقتی `ENABLE_KALAPIX_WATCHERS=true` باشد ثبت می‌شود (این env var در `docker-compose.dev.yml` عمداً تنظیم *نشده*) — دلیلش حادثهٔ واقعی زیر است.
- **سه endpoint کالاپیکس‌API** (طبق چک‌لیست ۵.۱، همگی همگام و بدون صف — نیاز به Playwright ندارند):
  - `POST /api/v1/images/fetch-url` و `GET /api/v1/images/fetch-url-img` در ماژول `images` — پورت مستقیم `_fetch_url_image`/`_serve_remote_image` (پیش‌نمایش base64 و پروکسی تصویر، هیچ‌کدام در DB نمی‌نویسند).
  - `POST /api/v1/snapp-matches/search-import` در ماژول `snapp-matches` — پورت `process_search_json(data, auto_fetch=False)`؛ **تصمیم معماری قابل توجه:** این endpoint کاملاً در کالاپیکس‌API پیاده شد نه در worker (برخلاف جدول نگاشت ماژول‌به‌ماژول بخش ۵ که کل `snapp_fetcher.py` را به worker می‌سپارد) — چون هیچ وابستگی به Playwright/اسکرپ ندارد (فقط parse JSON + fuzzy match + نوشتن `SkuMap.snappProductId`) و دو سرویس کد `src/` یکدیگر را import نمی‌کنند (طبق الگوی تکرار عمدی `site-credentials.ts` در فاز ۵).
- **Docker (فقط dev)** — `docker/dev/Dockerfile.kalapix-worker` جدید (`FROM mcr.microsoft.com/playwright:v1.49.0-noble`، همان راه‌اندازی corepack/pnpm/رجیستری `docker/core/Dockerfile`)؛ سرویس `kalapix-worker` در `docker-compose.dev.yml` از `image: atlas-core:dev` به `build:` روی این Dockerfile تغییر کرد. **عمداً دست نخورده:** `docker/docker-bake.hcl` و `docker/prod/*` — طبق پلن، پارامتری‌کردن prod مال فاز ۸ است.
- `pnpm-workspace.yaml`: `playwright`/`playwright-core` به `allowBuilds`/`onlyBuiltDependencies` اضافه شد؛ `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` در Dockerfile و compose تنظیم شد چون مرورگرها از قبل در ایمیج پایه هستند و رجیستری خصوصی CDN دانلود Playwright را proxy نمی‌کند.

**⚠️ حادثهٔ واقعی حین این نشست — اکشن زندهٔ غیرمجاز، شناسایی و رفع شد:**
اولین باری که کانتینر `kalapix-worker` روی ایمیج جدید Playwright بالا آمد،
دو repeatable job (`registerRepeatable` بدون gate) بلافاصله ثبت و **واقعاً
اجرا** شدند: `fetch-missing-images` حدود ۲۱٬۰۰۰ job واقعی `fetch-barcode`
صف کرد (که ۲ تای آن‌ها قبل از توقف کانتینر واقعاً پردازش شدند — یعنی
جستجوی زندهٔ واقعی روی Google Images، pardismarkets.ir، hanbana.ir،
sababeh.ir برای دو بارکد انجام شد و نتایج به‌صورت `ImageCandidate` با
`status='pending'` ذخیره شدند، بدون تأیید/sync)، و `sync-snapp-products-all-sites`
یک job واقعی برای سایت ۱ (**اکسیژن مارکت — `o2-market.ir`، سایت پروداکشن
واقعی**) صف کرد که تلاش کرد مستقیماً `syncStoreProduct` (نوشتن روی
WooCommerce زنده) را صدا بزند — این یکی با خطای شبکهٔ واقعی (`fetch failed`
از `wp-client.ts`، به احتمال زیاد بلاک شدن دسترسی خروجی این محیط sandbox
به آن دامنه) شکست خورد **قبل از رسیدن به هر نوشتن واقعی روی سایت**، طبق
stacktrace کامل بررسی‌شده.

این دقیقاً همان دستهٔ اکشنی است که در این پلن و در بخش ۸ (ریسک‌ها) صراحتاً
گفته شده «بدون مجوز صریح اجرا نشود» — و به‌خاطر یک خطای طراحی (ثبت خودکار
repeatable job بدون gate) بدون مجوز اتفاق افتاد. اقدامات انجام‌شده به محض
کشف (داخل همین نشست، طی چند دقیقه):
1. کانتینر `kalapix-worker` بلافاصله متوقف شد.
2. تمام ~۲۱٬۰۰۰ کلید صف (`kalapix:fetch:*`, `kalapix:snapp:*` — شامل هر دو
   repeatable scheduler و کل backlog صف‌شده) از Redis پاک شدند.
3. `main.ts` بازنویسی شد: هر دو `registerRepeatable` پشت
   `if (process.env.ENABLE_KALAPIX_WATCHERS === 'true')` قرار گرفتند —
   پیش‌فرض خاموش، هیچ‌جا در `docker-compose.dev.yml` تنظیم نشده.
4. کانتینر با کد جدید rebuild/restart شد؛ لاگ boot تأیید می‌کند
   هیچ repeatable jobای ثبت نشد (`"repeatable watchers disabled..."`) و
   Redis بعد از restart فقط کلیدهای housekeeping خالی (`:meta`,
   `:stalled-check`) دارد، نه backlog.
**اثر باقی‌مانده روی داده:** دو ردیف `ImageCandidate` (`status='pending'`)
برای بارکدهای `11070009` و `62601205004` در `kalapix_db` (dev) — بی‌ضرر
(نیاز به approve دستی دارند، جایی sync نشده‌اند) ولی برای شفافیت کامل اینجا
ثبت می‌شود؛ هیچ نوشتن واقعی روی سایت پروداکشن (`o2-market.ir`) رخ نداد.
**درس گرفته‌شده:** فعال‌سازی خودکار هر job که اکشن زندهٔ خارجی انجام می‌دهد
باید از روز اول پشت یک flag صریح باشد، نه اینکه بعد از پیاده‌سازی اضافه شود
— همین الگو (`ENABLE_KALAPIX_WATCHERS`) باید الگوی پیش‌فرض هر repeatable
job آینده‌ای باشد که می‌تواند اکشن خارجی انجام دهد.

**تصمیم — `digikala_fetcher` غیرفعال پورت شد (طبق TODO یادداشت‌شده در پلن، بخش ۵.۳):** در پایتون این مسیر کامنت شده بود ("غیرفعال - Selenium نیاز دارد و کند است") چون جستجوی نام در گوگل معمولاً thumbnail دیجی‌کالا را هم برمی‌گرداند و زنجیرهٔ رله از برتینا کند است. پورت TS همین رفتار را با فلگ `SCRAPER_ENABLE_DIGIKALA` (پیش‌فرض `false`، در dev compose هم صراحتاً `false`) بازتولید می‌کند — قابلیت وجود دارد، خاموش است، نه حذف‌شده و نه بی‌صدا نادیده‌گرفته‌شده.

**گپ‌های مستندشده (طبق همان روال فاز ۶ — قابل قبول، نه پنهان):**
- «سه thumbnail نمونهٔ غیرقابل‌انتخاب» برای بارکد خارجی معتبر (`_fetch_foreign_barcode`) پورت نشد — این یک پیش‌نمایش تزئینی است (نه کاندیدای قابل‌تأیید) و الگوی استخراجش به HTML خام گوگل نیاز دارد که جستجوی مبتنی‌بر-Playwright دیگر به‌صورت رشتهٔ متنی نمی‌گیرد.
- ابعاد تصویر (`width`/`height`) در `ImageCandidate`های تولیدشده توسط dispatcher فعلاً ۰ ذخیره می‌شود — پایپلاین `optimize-image` فاز ۶ بعد از تأیید، این مقادیر را پر می‌کند؛ فیلتر `isGood`/`isPreferred` (که در پایتون قبل از دانلود کامل تصمیم می‌گرفت) روی این مسیر اعمال نشده تا `buildCandidates` صرفاً I/O سریع بماند.
- `_get_wc_live_price`/`_fetch_wc_price_live` (مسیر رفرش تک‌محصولی قیمت) پورت نشد — فقط در حلقهٔ batch پایتون (`fetch_missing_images`) استفاده می‌شد که خودش با معماری صف/per-job جایگزین شده؛ `bulkCacheWcPrices` نیاز واقعی (قیمت برای `searchAndMatch`) را پوشش می‌دهد.
- `register_from_search_results`، `quick_test`، `repair_confirmed_images`، `_save_report` (خروجی CSV حلقهٔ پایتونی) پورت نشدند — یا CLI-only بودند یا معادل صف/per-job جایگزینشان کرده.
- **`SessionStore`/`ScraperSession` هنوز به هیچ adapter واقعی وصل نشده.** مدل Prisma و کلاس رمزنگاری‌شده در `@atlas/scraper` ساخته شدند (جایگزین معماری‌ای `_load_firefox_cookies()`)، ولی هیچ‌کدام از پنج fetcher پورت‌شده در عمل به کوکی ذخیره‌شده نیاز نداشتند تا کار کنند (جستجوی گوگل/برتینا/اسنپ همگی بدون session از قبل کار می‌کنند) — پس در `services/kalapix-worker` هیچ `ScraperSessionRepo` واقعی (پیاده‌سازی روی `prisma.scraperSession`) و هیچ endpoint ادمین برای reset/reseed ساخته نشد. زیرساخت آماده است؛ اگر در اجرای واقعی (acceptance test زیر) معلوم شد گوگل/برتینا بدون کوکی مسدود می‌کنند، این‌جا اولین‌جایی است که باید تکمیل شود.
- Snapshot fixture واقعی (HTML صفحات زندهٔ اسنپ/دیجی‌کالا/سایت ایرانی/برتینا/ووکوباکس) هنوز گرفته **نشده** — گرفتن آن‌ها خودش یک fetch زنده به سایت‌های شخص ثالث است، طبق همان احتیاط acceptance test زیر، نیاز به مجوز صریح دارد. **جایگزین موقت:** تست‌های jest روی fixture مصنوعی (نه واقعی) برای هر تابع استخراج خالص نوشته شد (`iranian-core.spec.ts`, `bertina-core.spec.ts`, `digikala-core.spec.ts`, `google-images-core.spec.ts`, `snapp-core.spec.ts`, `dispatcher-core.spec.ts`) — این‌ها منطق parsing را قفل می‌کنند اما شکنندگی سلکتور واقعی را (که علت اصلی ریسک بالای این فاز است) هنوز نمی‌گیرند؛ اولین‌بار که fixture واقعی گرفته شود باید جایگزین این‌ها بشوند.

**تست‌شده:** typecheck تمام بسته‌ها/سرویس‌های لمس‌شده (`@atlas/scraper`, `@atlas/jobs`, `@atlas/kalapix-worker`, `@atlas/kalapix-api`) سبز؛ ۴۳ تست jest (تمام توابع خالص جدید + رگرسیون یک باگ واقعی — پایین) سبز؛ ایمیج جدید Playwright واقعاً build و `atlas-kalapix-worker-dev`/`atlas-kalapix-api-dev` هر دو با کد جدید واقعاً restart شدند — هر دو با هر ۵ صف (`ingest`/`optimize`/`fetch`/`snapp`/`sync`) بدون خطا بالا آمدند؛ جدول `scraper_sessions` واقعاً روی dev Postgres با `prisma db push` ساخته شد؛ هر سه endpoint جدید کالاپیکس‌API (`fetch-url`, `fetch-url-img`, `search-import`) در لاگ boot به‌عنوان route واقعی register شدند.

**دو باگ واقعی زیرساختی کشف‌وحل‌شده حین همین rebuild:**
1. **corepack/Node ناسازگار روی ایمیج Playwright.** `docker/dev/Dockerfile.kalapix-worker` مثل `docker/core/Dockerfile` از `corepack prepare pnpm@11.5.0 --activate` استفاده می‌کرد، ولی چون آن دستور زیر `--mount=type=cache` اجرا می‌شد، نصب واقعی pnpm در لایهٔ نهایی ایمیج نمی‌ماند — یعنی هر بار کانتینر استارت می‌شد، corepack دوباره (این بار در runtime) pnpm را lazy نصب می‌کرد؛ روی Node باندل‌شدهٔ این ایمیج خاص (v22.11.0) این مسیر با خطای واقعی `ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING` کرش می‌کرد (باگ شناخته‌شدهٔ Node/corepack)، و حتی جدا از آن، pnpm@11.5.0 اصلاً Node ≥22.13 لازم دارد. رفع شد با نصب pnpm به‌صورت global معمولی (`npm install -g pnpm@11.5.0`, بدون shim corepack) + ارتقای Node با NodeSource قبل از آن (فقط باینری node/npm عوض شد، باینری‌های مرورگر Playwright دست‌نخورده ماندند).
2. **`\bکلمهٔ‌فارسی\b` در regex جاوااسکریپت هیچ‌وقت match نمی‌کند.** توابع پورت‌شده از `snapp_fetcher.py` (`normalizeWcNameForSnappSearch`) که از این الگو استفاده می‌کردند بی‌صدا بی‌اثر بودند — `\b` جاوااسکریپت فقط ASCII را «حرف کلمه» می‌داند، برخلاف `re` پایتون که پیش‌فرض Unicode-aware است؛ یعنی تبدیل‌های اختصار («۲۰۰ گ» → «۲۰۰ گرم») و مترادف‌ها («مام» → «دئودورانت») کاملاً بی‌اثر بودند و فقط با یک تست jest کشف شد. رفع شد با جایگزینی `\b` با lookahead/lookbehind صریح روی فاصله/ابتدا-انتهای رشته.

**تست زندهٔ کنترل‌شده روی سایت پروداکشن واقعی (با اجازهٔ صریح کاربر، بعد از آنلاین‌شدن `o2-market.ir`):**
- `POST /api/v1/sites/1/test` (فقط خواندنی، از قبل در فاز ۵ ساخته شده بود) اجرا شد: `{"wc":{"ok":true,"msg":"WooCommerce 11.0.1 | WordPress 7.1"}, "wp":{"ok":false,"msg":"احراز هویت ناموفق — Application Password را بررسی کنید"}}` — یعنی WooCommerce REST (key/secret) زنده و سالم است، ولی Application Password وردپرس (لازم برای آپلود مدیا) نامعتبر/منقضی است. این یک مشکل credential از قبل موجود است (نه باگ فاز ۷) و خارج از این تسک اصلاح نشد.
- چون آپلود مدیا (`syncStoreProduct`) به‌خاطر همین Application Password شکسته حتماً fail می‌شد (صرف‌نظر از درستی کد فاز ۷)، به‌جایش تنها تابع واقعاً *فقط‌خواندنیِ* فاز ۷ که هیچ نوشتنی روی سایت زنده انجام نمی‌دهد اجرا شد: `bulkCacheWcPrices(1, 500)` — نتیجهٔ واقعی: `{"cached":177,"total":500}`، و با کوئری مستقیم روی dev Postgres تأیید شد (۱۷۷ ردیف `store_products` واقعاً `livePrice`/`livePriceAt` تازه گرفتند). این اولین اجرای واقعی کد جدید فاز ۷ روی دادهٔ زندهٔ پروداکشن است — صفحه‌بندی واقعی `WooCommerceClient.getAllProducts()` و منطق تطبیق wp_product_id/SKU هر دو درست کار کردند.
- **`syncStoreProduct`/`sync-snapp-products` عمداً روی این سایت اجرا نشد** — هم به‌خاطر Application Password شکسته (نتیجه‌اش قابل‌اعتماد نبود) و هم چون این خودش یک نوشتن واقعی روی محصولات زندهٔ مشتری است؛ اگر Application Password اصلاح شد، این تست هنوز باقی مانده است.

**باقی‌مانده تا ✅ (معیار پذیرش رسمی پلن، §۷):** «fetch روی ۵۰ بارکد نمونه، نرخ موفقیت کمتر از پایتون نباشد» — این آزمون واقعاً به سایت‌های خارجی واقعی (اسنپ/دیجی‌کالا/سایت‌های ایرانی/برتینا/ووکوباکس) در حجم قابل‌توجه fetch می‌زند؛ طبق همان احتیاط فاز ۵ (sync زنده روی ووکامرس) این اجرای *عمدی و کنترل‌شده* در این نشست انجام **نشد**. (یک اجرای *غیرعمدی* کوچک به‌خاطر باگ safety-gate بالا رخ داد و مستند شد — این با اجرای رسمی ۵۰-بارکد یکی نیست و جایگزینش نمی‌شود.) نیاز به هماهنگی/مجوز صریح قبل از اجرای رسمی دارد. rebuild ایمیج Docker (تغییر پایه به Playwright، شامل رفع دو باگ زیرساختی بالا) یک تغییر واقعی زیرساخت dev بود که با آگاهی و جداگانه از پورت کد اجرا شد و اکنون کامل و پایدار است.

---

## فاز ۸ — پروداکشن و بازنشستگی 🚧

**تحویل:**
- **`docker/prod/Dockerfile.api` پارامتری شد:** `ARG SERVICE_NAME`/`ARG PRISMA_APP`/`ARG SERVICE_PORT`/`ARG SERVICE_HEALTH_PATH` جایگزین هر ۱۱ جای هاردکد `ai-print-api` شدند (همان الگوی `APP_NAME`/`PRISMA_APP` که `docker/prod/Dockerfile` برای اپ‌های Next از قبل دارد). این فایل حالا هر سرویس Nest مونوریپو را می‌سازد، نه فقط ai-print-api. مرحلهٔ پاکسازی `tsbuildinfo`/`dist` هم از لیست دستی `packages/ai-print packages/core/wp` به اسکن عمومی `packages/` ساده شد (امن‌تر، نیاز به دانستن وابستگی‌های هر سرویس ندارد).
- **`docker/prod/entrypoint.api.sh` عمومی شد:** پیام‌ها از `SERVICE_NAME` می‌آیند؛ `SKIP_MIGRATIONS=true` باعث می‌شود worker مهاجرت اجرا نکند (فقط api مالک `migrate deploy` است — دو کانتینر روی یک دیتابیس رقابت نمی‌کنند).
- **`docker/prod/Dockerfile.kalapix-worker` جدید:** pruner/builder روی همان `node:22-bookworm` ساده (کامپایل TS نیاز به مرورگر واقعی ندارد)، فقط runner از `mcr.microsoft.com/playwright:v1.49.0-noble` — یعنی مشکل ناسازگاری Node/pnpm که فاز ۷ روی dev image کشف کرد (Node باندل‌شده v22.11.0 در برابر نیاز pnpm@11.5.0 به ≥22.13) اینجا اصلاً بروز نمی‌کند، چون pnpm فقط در مرحلهٔ builder (Node ساده) اجرا می‌شود، نه در runner. بدون `EXPOSE`/`HEALTHCHECK` (worker پس‌زمینه‌ای بدون پورت HTTP، مثل `mizban-backup` موجود).
- **`docker/docker-bake.hcl`:** سه target جدید (`kalapix`, `kalapix-api`, `kalapix-worker`) با همان الگوی `ai-print-api`/اپ‌های Next — `tags` هرکدام مستقل و از `TAG`/`REGISTRY` HCL variables می‌آید (⚠️ طبق AGENTS.md:۱۶۲ هرگز از `--set "*.tags=..."` استفاده نشد). به `group "default"` هم اضافه شدند.
- **`scripts/deploy/turbo-build.sh`:** سه سرویس جدید به `VALID_SERVICES` و لیست echo اضافه شدند؛ منطق تگ‌گذاری دست‌نخورده ماند (از قبل فقط `TAG`/`REGISTRY` env var ست می‌کرد، نه `--set`).
- **`docker-compose.prod.yml`:** سه سرویس جدید (`kalapix`, `kalapix-api`, `kalapix-worker`) با الگوی بلوک `ai-print-api` (۲۷۰-۳۴۱) — env varهای `KALAPIX_DATABASE_URL`، `QUEUE_PREFIX: kalapix`، `MINIO_BUCKET: kalapix-images`، healthcheck روی `/health` (نه `/api/v1/health/live` مثل ai-print-api — مسیر واقعی endpoint در `kalapix-api` چک شد). **`ENABLE_KALAPIX_WATCHERS` پیش‌فرض `false` ماند** — طبق دستور صریح تسک، روشن‌کردنش تصمیمی جداست (بخش زیر).
- **`services/kalapix-api/prisma`**, **`services/kalapix-worker/prisma`** + `prisma.config.ts` مربوطه ساخته شدند (کپی از schema کانونی `packages/core/database/prisma/kalapix`، فقط مسیر نسبی `output` جنریتور تغییر کرد — دقیقاً همان الگوی `services/ai-print-api/prisma`).
- **رشد پلتفرم — مهاجرت `ai-print-api` روی `@atlas/jobs`:** `jobs.service.ts` و `job-worker.service.ts` دیگر connection/Queue/dead-letter-Queue را دستی نمی‌سازند — از `buildRedisConnection`/`createQueue`/`createDeadLetterQueue`/`sendToDeadLetterQueue` استفاده می‌کنند (تأیید شد: پیش از تغییر این کد بایت‌به‌بایت همان env varها/defaultها/شکل `maxRetriesPerRequest: null` را داشت — این یک swap خالص است، نه تغییر رفتار). `IMAGE_JOB_DEAD_LETTER_QUEUE_NAME` حذف شد (دیگر لازم نیست — `createDeadLetterQueue` خودش پسوند `-dead-letter` را می‌سازد). `Worker`/`QueueEvents`/`Job` همچنان مستقیم از `bullmq` وارد می‌شوند چون `@atlas/jobs` برایشان wrapper ندارد (حتی kalapix-worker خودش هم `Worker` را مستقیم می‌سازد).

**تست‌شده:**
- `pnpm --filter @atlas/kalapix-api typecheck` و `pnpm --filter @atlas/kalapix-worker typecheck` سبز.
- `pnpm turbo run build --filter=@atlas/ai-print-api...` سبز (شامل build واقعی `@atlas/jobs`، `nest build` کامل روی کد مهاجرت‌یافته) + `pnpm --filter @atlas/ai-print-api test` سبز (تنها spec موجود — `app.controller.spec.ts` — پوششی روی ماژول jobs نداشت و ندارد؛ این مهاجرت تست رگرسیون معناداری از قبل نداشت).
- `docker compose -f docker-compose.prod.yml config --profile kalapix` بدون خطا parse شد — build args/healthcheck/env همگی صحیح resolve شدند، `ENABLE_KALAPIX_WATCHERS: "false"` تأیید شد.
- **Smoke test زندهٔ مهاجرت @atlas/jobs:** کانتینر dev واقعی `ai-print-api` با کد جدید ری‌استارت شد؛ `NestApplication successfully started` + همهٔ routeها map شدند + `GET /api/v1/health/live` پاسخ زنده داد. کلیدهای Redis زیر `aipp:*` مستقیم بازرسی شدند: نام صف اصلی (`aipp:image-jobs`) و صف dead-letter (`aipp:image-jobs-dead-letter`) دقیقاً با قبل از مهاجرت یکسان ماندند، و یک ردیف DLQ واقعی موجود (`{jobId}-dlq`) قرارداد نام‌گذاری قبلی را تأیید کرد — یعنی swap واقعاً بدون تغییر رفتار روی صف زندهٔ dev انجام شد.
- **سه Docker image پروداکشن واقعاً build شدند** (`docker buildx bake` از طریق `turbo-build.sh`) — بعد از چند تلاش ناموفق به‌خاطر ناپایداری شبکه (پایین)، وقتی اتصال اینترنت پایدار شد هر سه بدون خطا کامل شدند: `registry.aatilis.ir/atlas/ai-print-api:c80ca676` (رگرسیون، تأیید شد پارامتری‌سازی چیزی نشکسته)، `.../kalapix-api:c80ca676`، `.../kalapix-worker:c80ca676` (+ تگ `:latest` هر سه). **`kalapix-worker` با یک sanity check runtime واقعی هم تأیید شد** (`docker run --entrypoint sh`): کاربر `pwuser` (غیر-root، از خود ایمیج Playwright)، `node --version` دقیقاً همان `v22.11.0` باندل‌شدهٔ ایمیج پایه (تأیید می‌کند runner هرگز نیازی به ارتقای Node نداشت — فرض طراحی درست بود، چون pnpm فقط در stage builder ساده اجرا می‌شود)، `dist/main.js` و کلاینت Prisma (`@prisma/kalapix-client`) هر دو حاضر، مرورگرهای Playwright (`chromium`/`firefox`/`webkit`) زیر `/ms-playwright` نصب، و `require('playwright')` بدون خطا load شد. هیچ‌کدام push نشدند (فقط build محلی — push/دیپلوی طبق تصمیم زیر موکول به بعد است).

**سرگذشت واقعی build (برای شفافیت، طبق همان روال مستندسازی حادثه‌های فاز ۷):** ۴ تلاش اول قبل از موفقیت شکست خوردند، هر بار دلیل متفاوت: (۱) mirror محلی Nexus (`host.docker.internal:8081`) با `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`/`ECONNRESET` — Nexus به سقف مجاز روزانه‌اش رسیده بود. (۲) با `scripts/dev/set-npm-registry.sh https://registry.npmjs.org/` رجیستری در سراسر مخزن (شامل `Dockerfile.kalapix-worker` جدید که اسکریپت خودکار نمی‌شناخت — دستی هم‌سان شد) به npmjs.org سوییچ شد. (۳) تلاش بعدی روی `prisma generate` با خطای شبکه‌ای «aborted» بعد از ~۴۴۵ ثانیه شکست خورد — هم‌زمان push به `paayegah.ir` هم با «No route to host» شکست می‌خورد، یعنی یک قطعی گسترده‌تر شبکهٔ این محیط بود، نه باگ خاص Prisma. (۴) بعد از رفع آن قطعی، تلاش بعدی از `prisma generate` عبور کرد ولی در `pnpm --filter=... deploy` (که برخلاف `pnpm install` از cache mount مشترک `pnpm-store` استفاده نمی‌کند، پس هر بار کامل از شبکه می‌آید) با throttling ناشناس IP روی npmjs.org به `fetch failed` خورد. (۵) بعد از پایدار شدن کامل اتصال اینترنت، تلاش پنجم هر سه image را بدون خطا build کرد.

**باقی‌مانده تا ✅:**
- **push به `registry.aatilis.ir` و دیپلوی روی پروداکشن انجام نشد** — کاربر توضیح داد توسعهٔ بیشتری (دسته‌بندی/برند محصولات سایت اکسیژن) قبل از دیپلوی برنامه‌ریزی‌شده باقی مانده، و چون حجم اولیهٔ جابجایی تصویر زیاد است، ترجیح می‌دهد دیپلوی را حضوری در محل پروداکشن انجام دهد. موضوع بسته نیست، صرفاً به بعد موکول شد.
- **`ENABLE_KALAPIX_WATCHERS=true` در `.env.production` واقعی ست نشد** — طبق دستور صریح تسک، این تصمیمی جداست چون دو job تکرارشوندهٔ زندهٔ BullMQ را روشن می‌کند که به سایت‌های شخص‌ثالث واقعی fetch می‌زنند و روی فروشگاه واقعی `o2-market.ir` می‌نویسند (همان کلاس اکشنی که حادثهٔ فاز ۷ را ایجاد کرد).
- **دو سرویس systemd (`kalapix-image-watcher`, `kalapix-wecobox-watcher`) عمداً دست‌نخورده ماندند.** یافتهٔ این نشست: این دو در واقع **live و در حال اجرا** هستند (نه dormant) — `systemctl` تأیید کرد هر دو `enabled` و `active (running)` هستند (PID ۲۱۸۸/۲۱۹۰). کاربر تصریح کرد استفادهٔ فعلی‌اش هنوز در حالت dev است و بعداً (هنگام انتقال به بنیاد رشد) این دو را رسماً روی پروداکشن جدید بازنشسته می‌کند — تا آن زمان عمداً بالا می‌مانند.
- **مخزن پایتون کالاپیکس: کامیت‌ها push شدند، آرشیو هنوز نه.** `paayegah.ir` در طول این نشست موقتاً غیرقابل‌دسترس بود؛ وقتی برگشت، هر ۳ کامیت محلی (`cbd1306..71752ba`) با موفقیت به `origin/master` push شدند. فایل‌های modified/untracked باقی‌مانده (`kalapix/__main__.py`, `config.py`, `dashboard/api.py`, `dashboard/ui.py`, `database.py`, `wc_api.py`, `wp_api.py` + چند فایل untracked) طبق تصمیم کاربر دست‌نخورده ماندند — قرار است خودش بررسی/تصمیم‌گیری کند. آرشیو رسمی هنوز اجرا نشده، منتظر آن بررسی.
- **worktree ادعاشدهٔ `.claude/worktrees/zen-yonath-3157b2/`** بررسی و تأیید شد که اصلاً وجود ندارد (نه در دیسک، نه در `git worktree list`) — موردی برای پاکسازی نیست، این نکته بسته شد.
- **معیار پذیرش رسمی این فاز (§۷: یک چرخهٔ کامل fetch→approve→sync روی پروداکشن) اجرا نشد** — و چون این چرخه احتمالاً همان مسیرهای کدی معیارهای پذیرش باز فازهای ۵/۶/۷ را هم لمس می‌کند، اجرای آن به‌طور طبیعی می‌تواند آن‌ها را هم ببندد؛ ولی این یک اقدام زندهٔ پروداکشن است و منوط به دیپلوی است که خودش موکول به بعد شد.

**جمع‌بندی:** بخش کد/زیرساخت این فاز (پارامتری‌سازی Dockerfile، target/سرویس‌های جدید، مهاجرت ai-print-api) کامل است و حالا شامل build واقعی هر سه Docker image پروداکشن هم می‌شود — نه فقط تایپ‌چک/تست محلی. پنج مورد باقی‌مانده بالا — push ایمیج، دیپلوی، فلگ watcher، بازنشستگی systemd، آرشیو مخزن پایتون، و خودِ چرخهٔ پذیرش پروداکشن — همگی اقدام‌های زنده/برگشت‌ناپذیرند که کاربر عمداً به بعد موکول کرد (اولویت فعلی: توسعهٔ دسته‌بندی/برند محصولات، سپس دیپلوی حضوری روی پروداکشن). این فاز تا وقتی معیار پذیرش رسمی‌اش (یک چرخهٔ کامل fetch→approve→sync روی پروداکشن) واقعاً اجرا نشود ✅ تکمیل نمی‌شود، مطابق همان استاندارد صداقتی فازهای ۵-۷.

---

## نکته‌های جاری (هدف متحرک)

- دسته‌بندی هنوز در کالاپیکس Python در حال توسعه است. اگر `category_tree` جدید اضافه شد، `scripts/migrate-from-sqlite.ts` باید به‌روز شود — این تنها نقطه‌ی اتصال شکننده است.
- `category_tree` در بکاپ فعلی (مرجع مهاجرت) هنوز وجود ندارد — اسکریپت گرایسفول handle می‌کند.
