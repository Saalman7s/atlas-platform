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
| **۷** | Worker اسکرپینگ | ⏳ | — | — |
| **۸** | پروداکشن و بازنشستگی | ⏳ | — | — |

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

## نکته‌های جاری (هدف متحرک)

- دسته‌بندی هنوز در کالاپیکس Python در حال توسعه است. اگر `category_tree` جدید اضافه شد، `scripts/migrate-from-sqlite.ts` باید به‌روز شود — این تنها نقطه‌ی اتصال شکننده است.
- `category_tree` در بکاپ فعلی (مرجع مهاجرت) هنوز وجود ندارد — اسکریپت گرایسفول handle می‌کند.
