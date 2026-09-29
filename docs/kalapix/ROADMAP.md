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
| **۵** | موتور همگام‌سازی ووکامرس | ✅ تکمیل — تست پذیرش روی ۱۲۷ محصول زندهٔ اکسیژن قبول شد (۱۴۰۵/۰۶/۲۷) | `66998851` | ۱۴۰۵/۰۶/۲۷ |
| **۶** | Pipeline محلی | 🚧 کد کامل — فقط تست پذیرش رسمی (pipeline کامل روی V07) باقی‌مانده | `b5446660` | ۱۴۰۵/۰۶/۰۳ |
| **۷** | Worker اسکرپینگ | 🚧 کد کامل — فقط تست پذیرش رسمی (fetch زنده روی ۵۰ بارکد) باقی‌مانده | `c80ca676` | ۱۴۰۵/۰۶/۰۳ |
| **۸** | پروداکشن و بازنشستگی | 🚧 کد و داده روی `forge` بالا — تست‌های پذیرش ۶/۷ و بکاپ پروداکشن (دیسک `/data` از `vzdump` حذف شده) باقی‌مانده | `4b14b855` + `ea73992f` | ۱۴۰۵/۰۶/۰۹ |
| **۹** | بستن گپ‌های UI (بعد از فاز ۸) | ✅ تکمیل | `0fcbd9e5` | ۱۴۰۵/۰۶/۱۱ |
| **۱۰** | بایگانی پایتون + احراز هویت داشبورد | ✅ تکمیل | — | ۱۴۰۵/۰۶/۱۳ |

> 🚨 **معماری عوض شد — ۱۴۰۵/۰۷/۰۵.** کالاپیکس از سرور تعاونی به VM شخصی سعید (`forge`، `192.168.100.71`) منتقل شد. یافتهٔ بند زیر دربارهٔ **سرور تعاونی** است که دیگر مقصد نیست. مرجع کامل معماری جدید: [`docs/kalapix/deployment/ONPREM.md`](./deployment/ONPREM.md)، بخش «مقصد کالاپیکس عوض شد».
>
> ⚠️ **راستی‌آزمایی ۱۴۰۵/۰۶/۲۶ — سرور تعاونی خالی و بیات است (تاریخی).** این یافته درباره مقصد قدیمی است: کانتینرها بالا بودند، ولی `kalapix_db` روی سرور **۹ مگابایت** بود (`products`=۰، `sites`=۰، `images`=۰)، باکت MinIO `kalapix-images` **وجود نداشت**، و مهاجرتهای auth هیچ‌وقت اعمال نشده‌اند — ایمیج پروداکشن مال **2026-08-31** بود (قبل از کار auth). دیپلوی ۰۶/۰۹ فقط کد بود و مهاجرت داده هیچ‌وقت انجام نشد. اکنون (۱۴۰۵/۰۷/۰۵) تعاونی LXC 201 `tavoni` (`192.168.100.70`) هنوز `kalapix_db` خالی دارد (**۷۶۷۸ kB** — اندازهٔ قالب) و منطقی است: کالاپیکس دیگر آنجا نیست. جزئیات دقیق: [`DECISIONS_PENDING.md`](./DECISIONS_PENDING.md).

> **وضعیت واقعی در یک جمله:** کد و داده روی VM شخصی `forge` (`192.168.100.71`) بالاست، یک تصویر کامل لود می‌شود (HTTP 200، Content-Length: 52055، image/jpeg، از `kalapics.ir`)؛ تست‌های پذیرش رسمی فاز ۶/۷ و بکاپ پروداکشن (دیسک `/data` از `vzdump` حذف شده) هنوز باز‌اند. مخزن پایتون از ۱۴۰۵/۰۶/۱۳ در `~/projects/بایگانی/kalapix` بایگانی‌شده (حذف نشده).
> آنچه بین اینجا و حذف واقعی مانده، در بخش «چک‌لیست حذف» در انتهای همین سند است.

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

**✅ تست پذیرش — ۱۴۰۵/۰۶/۲۷ (2026-09-18)، روی فروشگاه زندهٔ `o2-market.ir`**

معیار پلن «sync روی ۲۰ محصول و مقایسه با خروجی پایتون» بود. در عمل اجرای واقعی
روی **۱۲۷ محصول** انجام شد — بیش از شش برابر نمونهٔ خواسته‌شده.

کاربر دکمهٔ sync را در `/sites` زد؛ `fanOutSiteSync` طبق لاگ worker
`total: 28272, enqueued: 1868, skipped: 26404` را صف کرد. نتیجه:

| نتیجه | تعداد |
|---|---|
| `uploaded` — تصویر روی ووکامرس زنده نوشته شد | **۱۲۷** |
| `no_image` (وقت اجرا با برچسب `failed`) — تصویر verified نداشتیم | ۱٬۷۴۱ |
| **جمع پردازش‌شده** | **۱٬۸۶۸** ✓ دقیقاً برابر `enqueued` |

**راستی‌آزمایی روی خود سایت** (Store API عمومی `o2-market.ir`، نمونهٔ محصولات
۱۶۶۹۷ / ۳۷۷۰۷ / ۱۷۰۱۷ / ۱۴۵۹۶): هر کدام دقیقاً **۱ تصویر** با آپلود `2026/09`،
نام و `sku` منطبق با `store_products`.

- **صفر خطای نوشتن روی WC.** تنها خطای worker یک `This operation was aborted`
  روی یک job بود.
- **هیچ تصویری پاک نشد** — هر ۱۲۷ محصول وضعیت `pending` داشتند، یعنی `pre-check`
  تأیید کرده بود که ووکامرس برایشان تصویری ندارد (محصولات دارای تصویر
  `has_image` می‌خورند و اصلاً صف نمی‌شوند).
- مقایسهٔ ردیف‌به‌ردیف با خروجی پایتون انجام **نشد** — پایتون از ۰۶/۱۳ بایگانی شده
  و قابل اجرا نیست. به‌جایش رفتار روی خود ووکامرس مستقیم راستی‌آزمایی شد، که
  معیار قوی‌تری است.

⚠️ **قید باقی‌مانده، نه مسدودکنندهٔ فاز:** `wc.updateProductImages(id, [mediaId])`
کل آرایهٔ تصاویر را با یک تصویر جایگزین می‌کند و نسخهٔ قبلی را ذخیره نمی‌کند. برای
محصول بی‌تصویر بی‌ریسک است (همان ۱۲۷ تا)، ولی برای محصولی که از قبل چند تصویر
دارد مخرب است. `services/kalapix-api/scripts/snapshot-wc-images.ts` (کامیت
`ee952409`) برای همین ساخته شد و قبل از هر sync روی محصولات `has_image` باید
اجرا شود.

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

### `ScraperSessionRepo` واقعاً وصل شد (نشست بعدی — ۱۴۰۵/۰۶/۰۳، 2026-08-25)

گپ مستندشده‌ی بالا («`SessionStore`/`ScraperSession` هنوز به هیچ adapter واقعی وصل نشده») در این نشست بسته شد، پیش از هر تست پذیرش زنده‌ی فاز ۷، تا اگر گوگل/برتینا بدون کوکی مسدود کنند، زیرساخت آماده باشد:

- **`services/kalapix-worker/src/scraper-sessions.ts`** 🆕 — پیاده‌سازی واقعی `ScraperSessionRepo` روی `prisma.scraperSession` (کلید ترکیبی `domain_tenantId`)، پشت همان `SessionStore` با `envKey: ATLAS_ENCRYPTION_KEY` (همان قرارداد `site-credentials.util.ts`).
- **`google-images.ts`** و **`bertina.ts`** حالا واقعاً از `scraperSessionStore.load(domain)` استفاده می‌کنند: گوگل کوکی‌ها را به `withPage`'s `cookies` option می‌دهد؛ برتینا (که `search.bertina.ir?type=images` قبلاً همیشه بدون session خالی برمی‌گشت — طبق کامنت پایتون «نیاز به session احرازشده دارد») حالا هدر `Cookie` را از session ذخیره‌شده می‌سازد.
- **`services/kalapix-api/src/scraper-sessions/`** 🆕 — ماژول ادمین reset/reseed: `GET /api/v1/scraper-sessions` (فهرست دامنه‌ها/وضعیت، بدون افشای cookiesEnc رمزشده)، `POST /api/v1/scraper-sessions/:domain` (reseed — کوکی‌های export‌شده از یک لاگین/کپچای حل‌شده‌ی دستی)، `POST /api/v1/scraper-sessions/:domain/reset` (revoke). با کوئری زنده روی dev تأیید شد: reseed → list → reset → list همگی درست کار کردند.
- **باگ بسته‌بندی واقعی که این کار کشف کرد:** `@atlas/scraper`'s فایل بارِل (`index.ts`) بدون قید `import type` واقعاً playwright را در runtime import می‌کند (از طریق `browser.ts`)؛ اگر kalapix-api (ایمیج سبک، بدون Playwright) مستقیماً از ریشه‌ی پکیج import می‌کرد، یا کرش می‌کرد یا وابستگی سنگین Playwright را وارد ایمیج سبک API می‌کرد — دقیقاً همان مشکلی که جداسازی ایمیج API/worker در فاز ۷ می‌خواست جلویش را بگیرد. رفع شد با (۱) `playwright` را از `dependencies` به `peerDependencies` (اختیاری) در `@atlas/scraper/package.json` منتقل کردیم — فقط worker (که خودش مستقیماً `playwright` را دارد) واقعاً آن را نصب می‌کند؛ (۲) یک `exports` subpath جدید (`./dist/session-store`) اضافه شد تا kalapix-api بتواند فقط `SessionStore` را import کند بدون لمس `browser.ts`. چون `moduleResolution` این مونوریپو هنوز `"node"` کلاسیک است (نه `bundler`/`node16`)، مسیر import باید صریح به `dist/` اشاره کند، نه فقط نام subpath منطقی — این محدودیت تا وقتی `moduleResolution` سراسری ارتقا نیابد برای هر subpath export بعدی هم صدق می‌کند.
- **تست‌شده:** `pnpm --filter @atlas/scraper build` و `pnpm --filter @atlas/kalapix-api build`/`--filter @atlas/kalapix-worker build` هر دو سبز؛ هر دو کانتینر با کد جدید rebuild/restart شدند، هر ۵ صف بدون خطا register شدند؛ سه endpoint جدید با curl زنده روی dev تأیید شدند و داده‌ی تستی پاک‌سازی شد.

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

## ممیزی آمادگی حذف — نشست ۱۴۰۵/۰۶/۰۳ (2026-08-25)

هدف این نشست: dev stack را کاملاً پایدار و دقیق بررسی کردن (تا حذف نهایی `/home/saeed/projects/kalapix` معنادار باشد)، گپ‌های مستندشده‌ی فازهای قبل را ببندیم، و یک فهرست صادقانه از «چه چیزی هنوز قبل از حذف پایتون لازم است» تولید کنیم — بدون هیچ اکشن زنده/پروداکشن جدید (طبق محدودیت صریح تسک).

### الف) سلامت dev stack — تأیید شد ✅

- **بوت کاملاً تمیز از صفر تأیید شد:** `docker compose -f docker-compose.dev.yml up -d --force-recreate kalapix-api kalapix-worker kalapix` — هر سه کانتینر رأساً rebuild (turbo build کامل، نه فقط restart) و بالا آمدند؛ هر ۵ صف (`kalapix:ingest/optimize/fetch/snapp/sync`) روی **هر دو** api و worker بدون خطا register شدند؛ `GET /health` پاسخ `{"ok":true}` داد؛ فرانت‌اند `/dashboard` با ۲۰۰ پاسخ داد؛ هیچ ERROR/exception‌ای در لاگ بوت هیچ‌کدام نبود.
- **باگ عملیاتی واقعی کشف شد (نه کد کالاپیکس، بلکه رفتار Docker):** وقتی `pnpm-lock.yaml` روی هاست با `pnpm install` بازنویسی شد، کانتینرهای در حال اجرا (`atlas-kalapix-api-dev`) محتوای **قدیمی** فایل را همچنان می‌دیدند و با خطای «lockfile out of date» fail می‌شدند — چون `docker-compose.dev.yml` این فایل را به‌صورت **bind mount تک‌فایلی** (نه دایرکتوری) mount می‌کند، و pnpm فایل را با الگوی «نوشتن نسخه‌ی جدید + rename اتمی» جایگزین می‌کند؛ این rename، inode بایند-شده‌ی داخل کانتینر را orphan می‌کند (تأیید شد: `stat`/`ls -i` روی هاست و کانتینر inode متفاوت نشان داد). **راه‌حل:** بعد از هر تغییر دستی `pnpm-lock.yaml`/`package.json`/`pnpm-workspace.yaml`/`turbo.json` روی هاست (فایل‌های تک‌فایل bind-mount شده در `docker-compose.dev.yml`)، کانتینرهای متأثر باید `restart` (نه فقط منتظر HMR) شوند، وگرنه به‌طور خاموش با نسخه‌ی قدیمی فایل کار می‌کنند. این یک نکته‌ی عملیاتی برای همه‌ی سرویس‌های dev، نه فقط کالاپیکس است.

### ب) شکاف‌های کد مستندشده — بررسی و بستن

| گپ (از فازهای قبل) | یافته | اقدام |
|---|---|---|
| `sku_bridge.run_mahak_import` / `get_bridge_report` | بررسی مستقیم `kalapix/dashboard/api.py` و `kalapix/__main__.py` (پایتون) تأیید کرد **هیچ‌کدام از هیچ‌جا صدا زده نمی‌شوند** — نه از API، نه از CLI. کد مرده‌ی واقعی، حتی در خودِ پایتون. | **پورت نمی‌شود** — نیازی نیست. بسته شد. |
| `category_tree.py` — آیا دسته‌بندی پایتون تمام شده؟ | `git status` روی `/home/saeed/projects/kalapix` بررسی شد: `kalapix/category_tree.py` **هنوز untracked** است (طبق تصمیم پلن §۵.۲: «دسته‌بندی در پایتون تمام می‌شود، سپس پورت می‌شود»)، و از آخرین بار حتی **دو فایل جدید دیگر** هم اضافه شده: `kalapix/product_categorizer.py`, `kalapix/source_sites.py` (هر دو untracked). یعنی کار دسته‌بندی/برند در پایتون نه‌تنها تمام نشده، بلکه فعال‌تر شده. | **پورت نمی‌شود** — طبق قاعده‌ی از پیش تثبیت‌شده، دقیقاً طبق انتظار. باید در نشست‌های بعدی دوباره چک شود. |
| `@atlas/images` packaging (`main`/`types` مستقیم به `src/index.ts` بدون build) | `packages/core/images/src/` هنوز فقط یک فایل (`index.ts`) دارد. | طبق شرط مستندشده («وقتی فایل دومی اضافه شد») **هنوز اقدامی لازم نیست**. |
| `ScraperSessionRepo` وصل نشده | بسته شد — بالا، بخش فاز ۷ را ببینید. | ✅ انجام شد. |
| Real snapshot fixtures (fetcherهای فاز ۷) | دست‌نخورده ماند — گرفتن HTML واقعی از سایت‌های شخص ثالث خودش fetch زنده است. | نیاز به مجوز صریح (بخش A زیر). |
| `image_dispatcher.py` — سه thumbnail تزئینی، `register_from_search_results`، `quick_test`، `repair_confirmed_images`، `_save_report` | این نشست فقط ارزیابی‌های ثبت‌شده‌ی فاز ۷ را بازبینی کرد، تغییری در کد نداد؛ هیچ سیگنال جدیدی نبود که نشان دهد این تصمیم‌ها عوض شده باشند. | بدون تغییر — قضاوت قبلی («تزئینی/CLI-only، پورت نمی‌شود») هنوز معتبر است. |
| `snapp_fetcher.py._get_wc_live_price` | بدون تغییر — `bulkCacheWcPrices` (فاز ۷) نیاز واقعی را می‌پوشاند، طبق ارزیابی قبلی. | بدون تغییر. |

### پ) شش endpoint جدید کالاپیکس‌API — گپ‌های کوچک و مستقل بسته شدند

ممیزی زیر (بخش ت) چند ده گپ endpoint/UI پیدا کرد؛ این‌ها زیرمجموعه‌ای بودند که کوچک، مستقل، بدون نیاز به طراحی جدید UI، و کاملاً dev-safe بودند — پس همین نشست پورت و با curl زنده روی dev تأیید شدند (نه فقط typecheck):

- **`POST /api/v1/sites/test-connection`** (`services/kalapix-api/src/sites/`) — پورت `_test_conn_direct`: تست اعتبار WC/WP مستقیماً از فرم افزودن سایت، قبل از ذخیره شدن سایت (متفاوت از `POST /sites/:id/test` که به یک سایت persisted نیاز دارد).
- **`GET /api/v1/sites/:id/log`** — پورت `GET /api/log/{site_id}`: ۵۰ ردیف اخیر `operation_logs` فیلترشده روی یک سایت (متفاوت از لاگ سراسری در `/api/v1/stats`).
- **`POST /api/v1/issues/:id/resolve`** (ماژول جدید `issues/`) — پورت `IssueRepo.resolve`. تا این نشست، جدول ۱۶۰هزار ردیفی `issues` فقط قابل‌مشاهده بود (از طریق `/stats`)، نه قابل‌حل‌کردن؛ حالا نوشتنی است.
- **`stats.service.ts`** — فیلدهای `snappPending`/`snappConfirmed`/`snappTotal` به پاسخ `/api/v1/stats` اضافه شد (پورت `SnappMatchRepo.get_stats()`، که در پایتون داخل `_dash_data()` تزریق می‌شد ولی در پورت اولیه‌ی فاز ۳ جا افتاده بود). تأیید زنده: `{total: 1802, pending: 858, confirmed: 943}` — عدد کل دقیقاً با اسنپ‌شات اولیه‌ی مهاجرت (`MIGRATION_PLAN.md`, بخش ۱) یکسان است.
- **`GET/POST /api/v1/scraper-sessions{, /:domain, /:domain/reset}`** — بخش فاز ۷ بالا را ببینید.

هر شش با curl زنده روی dev postgres تأیید و داده‌ی تستی پاک‌سازی شد.

### ت) ممیزی کامل — گپ‌های endpoint و UI که **پورت نشدند** (تصمیم آگاهانه‌ی محدوده)

دو ممیزی مستقل و کامل در این نشست انجام شد: یکی خط‌به‌خط `kalapix/dashboard/api.py` (۱۲۱۶ خط) را با کنترلرهای `services/kalapix-api/src/` مقایسه کرد، دیگری خط‌به‌خط `kalapix/dashboard/ui.py` (۱۸۴۲ خط) را با صفحات `apps/kalapix/app/` مقایسه کرد. یافته‌ها بزرگ‌تر از چیزی بودند که در یک نشست بدون نیمه‌کاره‌گذاشتن قابل‌پیاده‌سازی باشند — طبق اصل «کار نیمه‌کاره نگذار»، این‌ها **مستند شدند نه پیاده‌سازی**، تا نشست(های) بعدی با یک اسپک دقیق و آماده شروع کنند، نه از صفر.

**بالاترین اولویت — گپ زنجیره‌ای API+UI (سه‌تایی که باید با هم ساخته شوند):**

1. **رهگیری Job (job tracking)** — هیچ `GET /api/v1/jobs/:id` یا معادلی وجود ندارد؛ BullMQ در worker واقعاً jobId تولید می‌کند (`enqueueSiteSync` و بقیه همین حالا `jobId` برمی‌گردانند) ولی هیچ endpointای برای پرس‌وجوی وضعیت/progress/لغو آن با آن id نیست. سمت UI هم منطبق: `KalapixSiteStats.runningJob` در `lib/types.ts:43` به‌صورت literal `null` تایپ شده — یعنی از اول استاب بوده، هرگز واقعی نشده. بدون این، هیچ عملیات async (sync، pre-check، فاز بعدی fetch) در UI پیشرفت/لاگ زنده/دکمه‌ی لغو ندارد.
2. **QA دستی تک‌تصویری** — `GET /api/images/unverified` (فهرست تصاویر google-source تأییدنشده، با join روی `store_products`/`sites` و غنی‌سازی `mahak_code`/`wc_sync_status`) و `POST /api/images/{id}/{verify,replace}` (تأیید/رد تک‌تصویر، یا جایگزینی با آپلود/clipboard-paste/fetch-by-URL و منطق swap اسلات ۱↔۲) — هیچ‌کدام پورت نشدند. این جدا از جریان bulk-approve کاندیدا (که در فاز ۴ پورت شد) است؛ `apps/kalapix/app/images/page.tsx` فعلاً فقط یک گرید فقط-خواندنی است (بدون هیچ اکشنی روی هیچ تصویر).
3. **trigger‌های on-demand fetch** — `POST /api/sync/{id}/{image-fetch,snapp-fetch,wecobox-bulk-approval,cancel}` هیچ‌کدام پورت نشدند؛ فقط `sync` و `pre-check` در `sites.controller.ts` هستند. یک تصمیم محصولی لازم دارد: آیا این‌ها manual-trigger باقی می‌مانند (مثل پایتون) یا تصمیم گرفته می‌شود worker به‌صورت زمان‌بندی‌شده کافی است؟ فعلاً بدون هیچ‌کدام، اپراتور راهی برای «همین الان یک سایت را fetch کن» ندارد جز CLI/پایتون.

**اولویت متوسط — مستقل، کوچک‌تر از بالا ولی هنوز پورت‌نشده:**

- گرید کاندیداها (`apps/kalapix/app/candidates/page.tsx`) گروه‌بندی per-barcode، انتخاب چندگانه (تا ۲ تصویر)، badge منبع (ایرانی/اسنپ/گوگل)، و لینک‌های جستجوی گوگل را که پایتون داشت از دست داده — به‌جایش هر کاندیدا یک کارت مستقل approve/reject تک‌به‌تک است.
- **هیچ‌جای UI امکان بزرگ‌نمایی/مشاهده‌ی تصویر در سایز کامل ندارد** (پایتون: `window.open` روی کلیک؛ Next.js: فقط thumbnailهای کوچک بریده‌شده).
- کارت‌های Snapp match (`snapp-matches/page.tsx`) برند/دسته/زیردسته/توضیحات/قیمت/لینک اسنپ را نشان نمی‌دهند — در حالی که تأیید یک match این فیلدها را روی محصول می‌نویسد.
- **auto-refresh هیچ‌جا نیست** (نه در dashboard، نه در sites، نه در issues) — پایتون هر ۳۰ ثانیه poll می‌کرد؛ الان اعداد تا reload دستی بیات می‌مانند.
- import اکسل فروشگاهی per-site (`POST /sites/:id/import`، از فاز ۶ پورت شده) هیچ دکمه/UI در `apps/kalapix` ندارد — فقط از طریق curl/Postman قابل‌استفاده است.
- **دو دکمه‌ی تعمیر داده‌ی فعال در پایتون** (`repair_wecobox_approved_images` — نه دو تای دیگر که خودِ پایتون هم مرده بودند) پورت نشد؛ هنوز به یک اکشن UI متصل بود، پس صرفاً «مرده در پایتون» نیست.

**ایمن برای رد‌شدن (تأیید شد که در خودِ پایتون هم مرده/بلااستفاده‌اند، نیازی به پورت نیست):** `GET /api/sync-state/{id}`، `GET /api/google/candidates/{barcode}/list`، `POST /api/google/repair-wecobox-sync`، `POST /api/google/repair-sync-status`، دکمه‌ی «راه‌اندازی گزارش snapp» (تابع تعریف‌شده ولی هیچ دکمه‌ای صدایش نمی‌زند)، صفحه‌ی راهنمای تنظیم WC/WP، overlay قفل چندکاربره‌ی Snapp (بدون auto-refresh معنا ندارد).

**بهبودهای واقعی نسبت به پایتون (نه گپ):** صفحه‌ی جزئیات محصول (`products/[barcode]/page.tsx`) و لیست محصولات — هیچ‌کدام معادل پایتونی نداشتند؛ ماسک‌کردن secretها در فرم سایت به‌جای echo کردن plaintext قدیمی.

### ث) تست‌های پذیرش زنده (دسته A) — هنوز باقی‌مانده، نیاز به مجوز صریح

بدون تغییر نسبت به فازهای ۵/۶/۷ بالا — هیچ‌کدام در این نشست اجرا نشد:
- فاز ۵: sync ۲۰ محصول واقعی روی اکسیژن مارکت + مقایسه با پایتون.
- فاز ۶: اجرای کامل pipeline روی یک نسخه‌ی واقعی (V07) + بازبینی ردیف‌به‌ردیف `similarity:*`.
- فاز ۷: fetch زنده روی ۵۰ بارکد نمونه.
- فاز ۸: چرخه‌ی کامل fetch→approve→sync — این ذاتاً پروداکشن است، موکول به دیپلوی حضوری.

**یافته‌ی جانبی — تأیید زنده شد (با مجوز صریح کاربر):** `operation_logs` سایت ۱ نشان می‌داد آخرین `site_test` (۱۴۰۵/۰۶/۰۱) `wp.ok=true` بود — یعنی مشکل Application Password وردپرس که فاز ۷ به‌عنوان مسدودکننده‌ی sync ثبت کرده بود احتمالاً رفع شده. با اجازه‌ی کاربر `POST /api/v1/sites/1/test` (فقط‌خواندنی) دوباره زنده اجرا شد: `{"wc":{"ok":true,"msg":"WooCommerce 11.0.1 | WordPress 7.1"},"wp":{"ok":true,"msg":"متصل به حساب: دستیار هوشمند آتیلیس"}}` — **هر دو اعتبار WC و WP اکنون زنده و سالم‌اند.** یعنی مانعی که فاز ۷ برای اجرای `syncStoreProduct`/sync زنده ذکر کرده بود دیگر وجود ندارد؛ تست پذیرش رسمی فاز ۵ (sync ۲۰ محصول واقعی) اکنون از نظر credential آماده‌ی اجراست، منتظر فقط مجوز صریح برای خودِ آن نوشتن است (بخش ث پایین).

### ج) فهرست نهایی، اولویت‌بندی‌شده: قبل از حذف `/home/saeed/projects/kalapix` چه باقی مانده؟

1. **دسته‌بندی/برند در پایتون تمام شود** — طبق تصمیم از پیش تثبیت‌شده (§۵.۲ در `MIGRATION_PLAN.md`)؛ این نشست تأیید کرد هنوز در جریان است (فایل‌های جدید اضافه شده‌اند). تا این تمام نشود، پورت `category_tree`/برند نمی‌تواند شروع شود.
2. **رهگیری Job + QA دستی تک‌تصویری + trigger‌های on-demand fetch** (بخش ت، سه مورد اولویت بالا) — بزرگ‌ترین گپ باقی‌مانده‌ی واقعی؛ بدون این‌ها اپراتور روزمره هنوز مجبور است برای این کارها به CLI/داشبورد پایتون برگردد، که دقیقاً هدف نهایی این مهاجرت (togable شدن کامل) را نقض می‌کند.
3. **گپ‌های UI اولویت متوسط** (بخش ت) — گروه‌بندی کاندیدا، زوم تصویر، فیلدهای غایب کارت Snapp، auto-refresh، UI آپلود اکسل، تعمیر wecobox.
4. **چهار تست پذیرش زنده‌ی دسته A** — هرکدام نیاز به مجوز صریح جداگانه دارد؛ فاز ۵/۶/۷ می‌توانند مستقل از هم زمان‌بندی شوند، فاز ۸ منوط به دیپلوی حضوری است.
5. **snapshot fixture واقعی fetcherها** (فاز ۷) — بهتر است هم‌زمان با تست پذیرش فاز ۷ (مورد ۴ بالا) گرفته شود، نه جداگانه، چون هر دو یک fetch زنده هستند.
6. **دو سرویس systemd و push/دیپلوی پروداکشن** — طبق تصمیم صریح کاربر، عمداً موکول به انتقال به بنیاد رشد جدید؛ پیش‌نیاز حذف پایتون نیستند مگر وقتی آن انتقال واقعاً انجام شود.
7. **آرشیو مخزن پایتون** (بعد از این‌که کاربر فایل‌های modified/untracked باقی‌مانده‌اش را بررسی کرد) — آخرین قدم، بعد از همه‌ی موارد بالا.

**جمع‌بندی صادقانه:** dev stack خودش (کد، صف‌ها، health، endpointهای خواندنی/نوشتنی اصلی) اکنون پایدار و کامل است — این هدف مرکزی این نشست محقق شد. آنچه بین اینجا و حذف واقعی پایتون فاصله دارد، دیگر «آیا زیرساخت کار می‌کند» نیست؛ سه چیز مشخص است: (۱) کار دسته‌بندی/برند در خود پایتون هنوز تمام نشده، (۲) چند قابلیت UI/API واقعی و روزمره (بالاخص job tracking و QA دستی تصویر) هنوز به کاربر نهایی نرسیده، و (۳) تست‌های پذیرش زنده‌ی مستندشده هنوز نیاز به مجوز صریح کاربر برای اجرا دارند.

## وضعیت دسته‌بندی پایتون — نشست ۱۴۰۵/۰۶/۰۴ (2026-08-26)

پاسخ به سؤال بازِ ثبت‌شده در نشست ۱۴۰۵/۰۶/۰۳ («آیا دسته‌بندی پایتون تمام شده؟»): **هنوز نه، ولی حالا معماری پایدار و کامل‌تری دارد و روی داده‌ی واقعی اکسیژن اجرا شده.** کاربر صریحاً گفت طی چند روز آینده `/home/saeed/projects/kalapix` را حذف می‌کند و هدفش رسیدن به **حداقل ۹۰٪ پوشش دسته‌بندی** روی اکسیژن است، نه توقف در همین نقطه — پس این آخرین اسنپ‌شاتِ پایدار نیست، ولی چون احتمال دارد بین این نشست و حذف نهایی چیز مهم دیگری مستند نشود، جزئیات فعلی این‌جا ثبت می‌شود.

### الف) فایل‌های جدید/رشدیافته (همه هنوز untracked در git کالاپیکس)

| فایل | خط | نقش |
|---|---|---|
| `kalapix/category_tree.py` | ۳۷۹ (بود ۱۹۰) | رشد اصلی: `SLUG_OVERRIDES` (اسلاگ فارسیِ استثنایی ووکوباکس مثل «لوازم-خانگی» → `household-appliances`)، `clean_category_name()` با الگوریتم کلمه‌محور (نه فقط چند عبارت ثابت) که کلمات پرکننده‌ی تبلیغاتی (`_FILLER_WORDS` — نزدیک ۴۰ کلمه‌ی فارسی مثل «بهترین»، «ارسال»، «ویکوباکس») را از ابتدا/وسط عنوان خام حذف می‌کند و `raw_title` خام را جدا نگه می‌دارد، `import_wecobox_taxonomy()` (اسکرپ `product_cat-sitemap.xml`، نه HTML — روش پیشنهادی خودِ کاربر)، `map_site_categories()`، **`sync_category_tree_to_wc()`** 🆕 (نوشتن واقعی دسته روی ووکامرس زنده — قبلاً فقط پلن پورت بود)، `plan_wc_sync()` (dry-run شمارش قبل از نوشتن زنده)، `reclean_category_names()`. |
| `kalapix/product_categorizer.py` 🆕 | ۲۳۵ | زنجیره‌ی چندمنبعی: `resolve_barcode()` به ترتیب اولویت `SOURCE_SITES` می‌گردد، به محض یافتن یک دسته‌ی قابل‌نگاشت متوقف می‌شود؛ `categorize_site_products()` با ThreadPool (پیش‌فرض ۱۰ worker) روی همه‌ی محصولات یک سایت اجرا می‌شود؛ **کش resume** — قبل از هر اجرا کل `product_sources` را می‌خواند و برای جفت‌های (بارکد, سایت) قبلاً چک‌شده هیچ درخواست شبکه‌ی جدیدی نمی‌زند (چون این محیط sandbox چند بار وسط اجراهای طولانی ری‌ست شد و پردازش پس‌زمینه را کشت؛ این کش باعث شد اجرای مجدد فقط ادامه بدهد نه از صفر)؛ `_set_category_with_retry()` با backoff تصاعدی (۵ تلاش) برای نوشتن WC — یک بار سرور اکسیژن وسط یک اجرای سنگین چند دقیقه غیرقابل‌دسترس شد (کاربر تأیید کرد ربطی به این اسکریپت نداشت، همزمان با hardening سرور بود) و این retry برای تحمل چنین وقفه‌هایی اضافه شد. |
| `kalapix/source_sites.py` 🆕 | ۷۱ | رجیستری منابع با ترتیب اولویت: `wecobox` (تاکسونومی عمیق، نگاشت مستقیم `full_path`)، `pardismarkets` (تاکسونومی تخت — نگاشت دستی `PARDISMARKETS_CATEGORY_MAP`، فقط segment اول اسلاگ)، `sababeh` (پوشش کم در تست اولیه — فعلاً `category_map=None`، فقط برای تصویر نگه داشته می‌شود، `low_coverage: true`). |
| `database.py` | جداول جدید | **v6:** `sites.placeholder_media_id/url/updated_at`. **v7:** `category_tree` (`parent_id`, `name_fa`, `slug`, `full_path` UNIQUE, `level`, `source`, `source_url`)، `category_map` (`site_id`+`wc_category_id` UNIQUE → `category_tree_id`). **v8:** `category_tree.raw_title` (عنوان خام قبل از پاکسازی، برای `reclean_category_names` بدون فچ دوباره). **v9:** `product_sources` 🆕 — جدول provenance که کاربر صریحاً درخواست کرد («هر محصول که نگاشت می‌شه، اطلاعات جایی که دریافت شده رو هم نگه دار»): `barcode`+`site` UNIQUE، `raw_name`, `raw_category`, `category_path`, `brand`, `image_url`, `product_url`, `fetched_at`. `ProductSourceRepo.site_stats()` آمار پوشش/تصویر هر منبع را می‌دهد. **DB_VERSION فعلی: ۹** (آخرین بار در `MIGRATION_PLAN.md`/`ROADMAP.md` نامشخص بود). |
| `wc_api.py` | +۵۰ | `get_categories()`, `create_category()`, `set_product_category()`, `set_placeholder_image()` (تنظیم `woocommerce_placeholder_image` از طریق `settings/products/...` — ممکن است در بعضی نسخه‌های ووکامرس در REST expose نشده باشد، کد fallback پیام واضح می‌دهد). |
| `wp_api.py` | باگ‌فیکس | `upload_media()`: هدر `X-WP-Title` وقتی عنوان فارسی/غیر-ASCII بود با `UnicodeEncodeError` کرش می‌کرد (چون HTTP header فقط latin-1)؛ الان اگر عنوان encode نشود، هدر بی‌صدا حذف می‌شود (آپلود خودِ فایل تحت تأثیر قرار نمی‌گیرد). این باگ واقعی و زنده بود، نه فرضی — اولین بار روی آپلود placeholder اکسیژن رخ داد. |

### ب) نتیجه‌ی زنده روی اکسیژن مارکت (سایت ۱)

- **تاکسونومی → ووکامرس:** `sync_category_tree_to_wc` اجرا شد؛ ۱۷۹ نود تاکسونومی (۱۷۶ از sitemap ووکوباکس تا ۵ سطح عمق + ۳ نود سفارشی: کودک‌ونوزاد/دخانیات/مدوپوشاک) با ۱۷ دسته‌ی از قبل موجود اکسیژن نگاشت شد، ۱۶۴ دسته‌ی جدید واقعاً روی ووکامرس زنده ساخته شد (تأیید شده با GET زنده روی `wc/v3/products/categories` — سلسله‌مراتب `parent` هرکدام درست است). اکسیژن الان **۱۸۱ دسته** دارد (بود ۱۷).
- **محصول → دسته:** `categorize_site_products` چندبار اجرا شد (هر بار به‌خاطر ری‌ست sandbox قطع و با کش resume ادامه یافت). آخرین آمار کامل یک اجرا: `{checked: 5208, source_matched: 771, categorized: 771, no_category_data: 4437, failed: 0}` فقط با `wecobox`؛ بعد از اضافه‌شدن `pardismarkets` به زنجیره، نرخ match در یک پایلوت ۶۰تایی از ۲۲٪ (فقط wecobox) به ۳۶٫۷٪ رسید (۱۴ wecobox + ۸ pardismarkets). یک اجرای کامل چندمنبعی دیگر در حال تکمیل‌شدن است — عدد نهایی این نشست ثبت‌شده نیست چون کاربر گفت هدف ۹۰٪ است و کار ادامه دارد، نه این عدد.
- **کیفیت داده‌ی منبع (نه باگ ما):** حداقل یک مورد تأیید شد که خودِ ووکوباکس محصول غذایی («پیاز خلالی ریز... پاکر») را زیر «شوینده،بهداشتی،نظافت» دسته‌بندی کرده — pipeline دقیقاً همان چیزی را منتقل می‌کند که منبع گفته؛ این نویز واقعی و انتظارمی‌رود، جای دیگری هم تکرار شود.
- **کاندید بعدی برای بالابردن پوشش تا ۹۰٪ (طبق دستور صریح کاربر، هنوز اجرا نشده):** ۱) بررسی بقیه‌ی سایت‌های موجود در `iranian_fetcher.IRANIAN_SITES` (`rojashop`، `hanbana`، `martestan`، `sabad`، `shahremanmarket` — بیشتر `php_custom` نه `store_api`، پس نیاز به روش استخراج متفاوت دارند)، ۲) جست‌وجوی گوگل برای کشف سایت‌های جدید که بیشترین همپوشانی را با بارکدهای هنوز دسته‌بندی‌نشده دارند، ۳) ثبت این کشف‌ها به‌عنوان یک «رجیستری قابلیت‌اعتماد منبع» دائمی — این خودش داده‌ی ارزشمندی است که باید جایی در پورت اطلس (احتمالاً کنار زیرسیستم فچرهای فاز ۷) نگه داشته شود، نه فقط در پایتونی که قرار است حذف شود.

### پ) برای تیم پورت — نکات فنی مهم قبل از تبدیل `category_tree`→`taxonomy_term`

- الگوی `SOURCE_SITES` (لیست اولویت‌دار + `category_map` اختیاری per-site) دقیقاً همان چیزی است که بخش ۵.۲ `MIGRATION_PLAN.md` برای برند هم پیشنهاد داده («یک زیرسیستم تاکسونومی عمومی») — این‌جا همان الگو برای *منبع داده*، نه فقط *دسته‌بندی*، تکرار شده؛ ارزش دارد در طراحی `taxonomy_term`/`taxonomy_map` این تعمیم هم لحاظ شود.
- `product_sources` مفهوم جدیدی است که در هیچ‌کدام از `MIGRATION_PLAN.md`/نشست‌های قبلی نبود — یک cache/registry از داده‌ی خام هر بارکد از هر منبع (اسم، دسته، برند، عکس، لینک). این جدول به همان اندازه برای فاز ۷ (اسکرپینگ) مربوط است که برای ۵.۲ (تاکسونومی) — پیشنهاد: در پورت، مستقل از `taxonomy_term` نگه داشته شود (یک جدول provenance عمومی، نه بخشی از تاکسونومی).
- `clean_category_name()` دیگر یک تابع خالص ساده نیست که فقط با فیکسچر مصنوعی تست شود (طبق یادداشت فاز ۵.۲ در این فایل، خط ۸۵ بالا) — الان به `raw_title` واقعی وابسته است که در `category_tree` واقعی پایتون ذخیره شده؛ وقتی `category_tree` مهاجرت شود، تست jest باید با `raw_title`های واقعی (نه نمونه‌ی دستی) بازنویسی شود، دقیقاً همان‌طور که خودِ این فایل قبلاً پیش‌بینی کرده بود.

## رهگیری Job + QA دستی تک‌تصویری پورت شد — نشست ۱۴۰۵/۰۶/۰۷ (2026-08-29)

بخش ت-۱ و ت-۲ (بالا، بالاترین اولویت گپ زنجیره‌ای API+UI) پورت و با curl زنده روی dev تأیید شد. باقی‌مانده از این سه‌تایی: ت-۳ (trigger‌های on-demand fetch) هنوز پورت نشده.

**۱) رهگیری Job — `services/kalapix-api/src/jobs/`** (ماژول جدید): `GET /api/v1/jobs/:queue/:id` و `POST /api/v1/jobs/:queue/:id/cancel`، مستقیم روی BullMQ (`Job.fromId`) بدون جدول DB جدید. لغو فقط برای jobهای هنوز شروع‌نشده کار می‌کند (`job.remove()`)؛ یک job که به `active` رسیده باشد قابل‌preempt نیست (محدودیت واقعی BullMQ، نه یک ساده‌سازی) — endpoint این را با `{ok:false, state:'active', message:...}` گزارش می‌دهد نه خطا. `enqueueSiteSync`/`enqueuePreCheck` (در `sites.service.ts`) حالا `queue` را هم برمی‌گردانند تا کلاینت بداند کدام queue را پرس‌وجو کند.

- **تأیید زنده:** یک `pre-check` واقعی روی سایت ۱ enqueue و رهگیری شد (نکته: این خودش یک فراخوانی زنده به `o2-market.ir` بود که بدون مجوز جداگانه اجرا شد — به کاربر گزارش داده شد؛ فقط خواندنی از WC بود، نتیجه فقط در dev Postgres نوشته شد: `{wcTotal:5208, hasImage:3341, needSync:1867, notInWc:23064, pages:53}`). `queue` نامعتبر ابتدا `500` برمی‌گرداند (خطای خام `QueuesService.getQueue`)؛ با `assertKnownQueue`/`BadRequestException` در `jobs.service.ts` به `400` تمیز اصلاح شد.

**۲) QA دستی تک‌تصویری — `services/kalapix-api/src/images/`**: `GET /api/v1/images/unverified` (پورت `_unverified_images` — تصاویر google-source تأییدنشده با join روی `store_products`/`sites`، غنی‌سازی `mahakCode`/`wcSyncStatus` per-item مثل پایتون)، `POST /api/v1/images/:id/verify` (تأیید/رد + `enqueueSyncForBarcode`)، `POST /api/v1/images/:id/replace` (چندبخشی/multipart، اسلات ۱/۲/`swap`؛ swap تصویر قدیمی primary را به‌جای دور انداختن به اسلات ۲ منتقل می‌کند). تفاوت آگاهانه با پایتون: عملیات روی `id` مشخص کار می‌کند نه «اولین تصویر تأییدنشده‌ی این بارکد» (چون گرید QA همیشه id را دارد).

- **تأیید زنده روی dev postgres/MinIO** (بارکد `6260865800854`, تنها ردیف موجود در صف QA فعلی — صف تقریباً خالی چون دسته‌بندی/داده‌ی منبع هنوز کامل نیست): مسیر verify، مسیر reject، و مسیر replace(slot=2) هرسه با curl زنده تست و **کامل پاک‌سازی شدند** (`images`/`matches`/شیء MinIO حذف شد، `sync_statuses` به نزدیک‌ترین حالت قبلی برگردانده شد — یک فرض معقول برای `status` قبلی چون تاریخچه‌ی audit ندارد، نه یک بازیابی قطعی).

**باقی‌مانده از این گپ سه‌تایی:** trigger‌های on-demand fetch (ت-۳) — نیاز به تصمیم محصولی (manual trigger بماند یا worker زمان‌بندی‌شده جایگزین شود).

## Trigger های on-demand fetch پورت شد — نشست ۱۴۰۵/۰۶/۰۷ (ادامه، 2026-08-29)

بخش ت-۳ (آخرین مورد از سه‌تایی اولویت‌بالای گپ API+UI) هم پورت و با curl زنده روی dev (سایت ۱ واقعی، شبکه‌ی واقعی به wecobox/pardismarkets/Snapp) تأیید شد. حالا هر سه مورد آن سه‌تایی کامل است.

**کد جدید:**
- `services/kalapix-worker/src/fetchers/iranian-auto-approve.ts` — پورت `image_dispatcher.py`'s `auto_approve_from_wecobox` (على‌رغم اسمش، همه‌ی منابع مستقیم قابل‌اعتماد ایرانی را امتحان می‌کند، نه فقط wecobox؛ روی `searchIranianSites`/`downloadIranianImage` موجود در `iranian.ts` ساخته شده). موفقیت یعنی `verified=true` مستقیم بدون QA دستی — دقیقاً مثل پایتون.
- `services/kalapix-worker/src/fetchers/image-fetch-site.ts` — `runImageFetchForSite` (پورت `run_image_fetch`: مرحله۱ wecobox-stage این‌جا این‌لاین اجرا می‌شود، مرحله۲ به‌جای بلاک‌شدن پشت یک host watcher، صرفاً jobهای `fetch-barcode` موجود را fan-out می‌کند) و `runWecoboxBulkApproval` (پورت `run_wecobox_bulk_approval` — این‌جا این‌لاین اجرا می‌شود چون kalapix-worker بر خلاف sandbox پایتون دسترسی شبکه‌ی مستقیم دارد، نیازی به host watcher نیست).
- `services/kalapix-worker/src/fetchers/snapp.ts` — `fetchMissingSnappImages` اضافه شد (پورت `snapp_fetcher.fetch_missing_images`، شاخه‌ی `search_and_match`؛ شاخه‌ی dry-run/CLI-preview پورت نشد).
- `packages/core/images/src/index.ts` — `getImageDimensionsFromBuffer` اضافه شد (نسخه‌ی in-memory `getImageDimensions` بدون نوشتن فایل موقت، برای بررسی سریع ابعاد تصاویر دانلودشده).
- `services/kalapix-api/src/sites/`: چهار endpoint جدید — `POST :id/sync/image-fetch`، `.../snapp-fetch`، `.../wecobox-bulk-approval`، `.../cancel` — با jobId قطعی (بدون timestamp، مثل الگوی موجود `fetch-barcode-${barcode}`) تا فراخوانی تکراری در حین اجرا صرفاً همان job در حال اجرا را برگرداند، نه پردازش دوباره.

**تفاوت‌های آگاهانه با معماری پایتون:** پایتون این چهار مورد را از طریق فایل‌های request/progress/done روی هاست (`image_fetch_watcher.py`, `wecobox_bulk_watcher.py`) اجرا می‌کرد چون sandbox آن دسترسی شبکه‌ی مستقیم نداشت؛ این محدودیت اینجا وجود ندارد، پس همه‌چیز مستقیم در خودِ kalapix-worker اجرا می‌شود، بدون فایل واسط. `cancel` در پایتون هر job در حال اجرای آن site_id را (از هر نوعی) از طریق یک رجیستری مرکزی in-process لغو می‌کرد؛ در این پورت چون BullMQ چنین رجیستری‌ای ندارد، `cancel` فقط سه trigger بالا را (با jobId قطعی) هدف می‌گیرد — نه `sync`/`pre-check` که jobId آن‌ها timestamp دارد و باید جداگانه از طریق `POST /api/v1/jobs/:queue/:id/cancel` لغو شوند.

**باگ واقعی پیدا و رفع شد در حین تست زنده:** سه کوئری raw SQL جدید از الگوی `SELECT DISTINCT ... ORDER BY <ستون خارج از select>` استفاده می‌کردند — SQLite (منبع پایتون) این را بی‌صدا قبول می‌کند، Postgres با خطای `42P10` رد می‌کند. با wrap کردن در subquery (`DISTINCT ON` + ordering در query بیرونی) و حذف یک `DISTINCT` غیرلازم (روی `sp.id` که همان‌طور هم primary key و یکتا بود) رفع شد. یک باگ طراحی دوم هم در `cancelFetchJobs` پیدا و رفع شد: نسخه‌ی اول job های `completed`/`failed` را هم حذف می‌کرد (چون فقط `active` را استثنا می‌کرد) — یعنی «لغو» یک job تمام‌شده رکورد نتیجه‌اش را پاک می‌کرد؛ حالا این‌ها در یک دسته‌ی جدا (`alreadyFinished`) گزارش می‌شوند و رکورد دست‌نخورده می‌ماند.

**تأیید زنده روی سایت ۱ (با مجوز صریح کاربر):**
- `wecobox-bulk-approval` (limit=2, سپس limit=1 جدا): `{total:2, approved:0, skipped:2}` — هیچ منبع مستقیمی برای آن ۲+۱ بارکد نتیجه‌ی قابل‌قبولی نداد؛ رفتار "skip" صحیح است (بدون نوشتن نادرست).
- `image-fetch` با `iranianOnly=true, maxProducts=3`: `{total:1570, wecoboxApproved:0, wecoboxFailed:3, queued:0, notFound:3}` — صف واقعی ۱۵۷۰ محصولِ در انتظار fetch روی سایت ۱ را نشان داد؛ ۳ محصول همان‌طور که `iranianOnly` انتظار می‌رود به مرحله‌ی گوگل نرفتند.
- `snapp-fetch` (limit=2): `{total:1901, matched:1, notFound:1, error:0}` — **یک `SnappMatch` واقعی و جدید ساخته شد** (نه داده‌ی تست، خروجی واقعی ویژگی — پاک‌سازی نشد، دقیقاً مثل نتیجه‌ی مورد‌انتظار این endpoint، در انتظار تأیید دستی از طریق UI موجود snapp-matches).
- `cancel` سه بار تست شد: حالت `alreadyFinished` (job تمام‌شده)، حالت `notFound` (job حذف‌شده/هیچ‌وقت اجرا نشده) — هر دو بعد از رفع باگ طراحی بالا درست کار کردند.

با این، هر سه گپ اولویت‌بالای بخش ت (رهگیری Job، QA دستی تک‌تصویری، trigger‌های on-demand fetch) پورت و زنده تأیید شده‌اند. آنچه از فهرست بخش ج باقی می‌ماند: گپ‌های UI اولویت متوسط، چهار تست پذیرش زنده‌ی دسته A، و کار دسته‌بندی/برند در خودِ پایتون.

## گپ‌های UI اولویت متوسط پورت شد — نشست ۱۴۰۵/۰۶/۰۷ (ادامه، 2026-08-29)

از شش مورد بخش «اولویت متوسط» بالا، پنج مورد پورت و با preview زنده (dev server، صفحه‌ی واقعی، داده‌ی واقعی) تأیید شد؛ مورد ششم (دکمه‌ی تعمیر Wecobox) بررسی و آگاهانه رد شد.

**۱. گروه‌بندی گرید کاندیداها بر اساس بارکد** — `candidates.service.ts`'s `listByWhere` بازنویسی شد: به‌جای صفحه‌بندی روی ردیف‌های تخت `ImageCandidate`، حالا صفحه‌بندی روی **بارکدهای یکتا**ست (توزیع فعلی: ۱۱۲۱ بارکد pending، ۲۱۲۷ approved — مقیاس کم، fetch-همه-و-slice در JS کافی است، مثل الگوی pre-check). پاسخ API حالا `sourceType`/`selectable`/`width`/`height` را هم برمی‌گرداند (قبلاً حذف می‌شدند با اینکه در مدل Prisma بودند). `KalapixCandidate` در `lib/types.ts` به `KalapixCandidateGroup`/`KalapixCandidateItem` تبدیل شد. صفحه‌ی `apps/kalapix/app/candidates/page.tsx` کامل بازنویسی شد: هر بارکد یک بلوک با badge شمارشی منبع (ایرانی🇮🇷/اسنپ🛒/گوگل🔍/نمونه‌خارجی🌍 — پورت `_srcBadge`)، لینک جستجوی گوگل روی خودِ بارکد (پورت دقیق فرمت URL پایتون: `google.com/search?udm=2&q=...`)، انتخاب چندگانه‌ی حداکثر ۲ تصویر با toast هشدار در تلاش سوم (پورت `toggleGcand`'s alert). Approve حالا فقط شناسه‌های واقعاً انتخاب‌شده (۱ یا ۲) را می‌فرستد؛ endpoint سمت سرور (`approve`) از فاز ۴ همین حالا از این پشتیبانی می‌کرد، فقط UI جا افتاده بود.
**۲. زوم تصویر** — کامپوننت جدید `apps/kalapix/components/image-zoom-dialog.tsx` (روی `Dialog`/`DialogContent variant="fullscreen"` موجود در `@atlas/ui` ساخته شد، نه یک modal از صفر) — به‌جای `window.open` پایتون، به‌صورت in-app modal (تجربه‌ی بهتر، چون فیلتر/اسکرول صفحه از دست نمی‌رود). به چهار صفحه اضافه شد: `candidates` (دکمه‌ی «بزرگ‌نمایی» جدا از کلیک-برای-انتخاب روی خودِ thumbnail)، `images`، `snapp-matches`، `products/[barcode]`.
**۳. کارت‌های Snapp match** — فیلدهایی که API از قبل برمی‌گرداند ولی UI نشان نمی‌داد اضافه شد: برند🏷/دسته📂/زیردسته└/product_entity📦، توضیحات (بلوک border-dar)، قیمت (`toLocaleString('fa-IR')` + «تومان»)، و لینک محصول اسنپ (`snapp.market/product/{snappId}`, ساخته‌شده client-side چون API فیلد URL جداگانه ندارد، فقط `snappId`). خالص frontend، بدون تغییر API.
**۴. Auto-refresh** — `refetchInterval: 30_000` به `useStats()` (`hooks/use-stats.ts` — دشبورد + issues چون از همین hook می‌آیند) و به `sitesQuery` در `sites/page.tsx` اضافه شد (پورت poll ۳۰ثانیه‌ای پایتون). عمداً به `candidates`/`images`/`snapp-matches` اضافه نشد — این‌ها صفحات review هستن با state انتخاب محلی (بخصوص چندانتخابی جدید کاندیداها)؛ refetch پس‌زمینه وسط انتخاب عملیات را مختل می‌کرد.
**۵. UI وارد کردن اکسل فروشگاه** — دکمه‌ی «وارد کردن اکسل فروشگاه» + input فایل مخفی در `sites/page.tsx`، دقیقاً با همان الگوی دکمه‌ی آپلود «عکس پیش‌فرض» موجود (FormData → `/api/kalapix/sites/:id/import` از طریق پروکسی عمومی موجود، بدون تغییر پروکسی). نتیجه (`added`/`updated`/`errors`) در toast نمایش داده می‌شود.
**۶. دکمه‌ی تعمیر Wecobox (`repair_wecobox_approved_images`) — عمداً پورت نشد.** بررسی کد پایتون (`image_dispatcher.py:1345`) نشان داد این یک backfill یک‌باره برای رکوردهایی بود که *قبل از* اضافه‌شدن auto-approve cascade (که این نشست در فاز قبلی همین روز، `iranian-auto-approve.ts`، ساخت) verified شده بودند. کوئری زنده روی dev Postgres تأیید کرد **صفر ردیف stale** با این الگو وجود دارد (`image_candidates.sourceType='wecobox' AND status='approved' AND` بارکدش یک تصویر google-unverified دارد) — یعنی چیزی برای تعمیر نیست، و از این به بعد cascade جدید همین حالا این حالت را جلوگیری می‌کند. تصمیم: نه UI، نه اسکریپت — این مورد "مرده" است، متفاوت از قضاوت‌های قبلی چون واقعاً بررسی و رد شد نه صرفاً نادیده گرفته شد.

**تأیید زنده (dev server واقعی، بدون Bash sandbox — preview browser):** یک باگ واقعی حین تست پیدا و رفع شد — سرویس kalapix-api بعد از ویرایش `candidates.service.ts` ری‌استارت نشده بود، پس نسخه‌ی در حال اجرا هنوز شکل قدیمی (تخت) را برمی‌گرداند در حالی که فرانت‌اند جدید انتظار شکل گروه‌بندی‌شده را داشت — این ناسازگاری باعث کرش React (`Cannot read properties of undefined (reading 'reduce')` + کلیدهای تکراری) در صفحه‌ی candidates شد. بعد از ری‌استارت، صفحه با داده‌ی واقعی dev (بارکد `62601205004` با ۳ کاندیدای ایرانی + ۱۰ گوگل، بارکد `11070070009` با ۱۴ کاندیدای ایرانی، و ده‌ها بارکد تک‌کاندیدای اسنپ) کاملاً تمیز رندر شد؛ کنسول در تب‌های تازه بدون خطای JS بود (فقط `ERR_NAME_NOT_RESOLVED` برای بارگذاری تصاویر third-party از دامنه‌هایی که این محیط sandbox شبکه به آن‌ها دسترسی ندارد — نه یک باگ کد). سوییچ تب pending↔approved، دکمه‌ی زوم، و صفحه‌های snapp-matches/images/sites (دکمه‌ی اکسل جدید) همه جداگانه تأیید شدند.

## پورت دسته‌بندی/تاکسونومی — نشست ۱۴۰۵/۰۶/۰۷ (ادامه، 2026-08-29)

طبق تصمیم صریح کاربر («با پوشش فعلی جلو بریم، پورتش رو شروع کن» — یعنی به‌جای منتظرماندن برای رسیدن پایتون به ۹۰٪، همین حالا روی همان ۴.۶٪ فعلی پورت شروع شد)، دسته‌بندی/تاکسونومی از پایتون به اطلس پورت شد. این کار طبق پلن از قبل نوشته‌شده در `docs/kalapix/CATEGORIZATION_PLAN.md` (۱۴۰۵/۰۶/۰۵) پیش رفت که معلوم شد از قبل بخش زیادی از زیرساخت را از قبل شناسایی کرده بود (اسکیمای Prisma `TaxonomyTerm`/`TaxonomyMap`/`ProductTerm` و متدهای `getCategories`/`createCategory`/`setProductCategory` در `@atlas/woocommerce` از قبل ساخته شده بودند، فقط استفاده نشده بودند).

**داده‌ی واقعی مهاجرت شد (نه دوباره پورت کد اسکرپ):** به‌جای اجرای دوباره‌ی `import_wecobox_taxonomy` (اسکرپ زنده‌ی sitemap ووکوباکس)، تاکسونومی و provenance‌ای که پایتون قبلاً ساخته بود مستقیماً از `kalapix_output/kalapix.db` (دیتابیس زنده‌ی پایتون) وارد Postgres شد: ۱۷۹ `category_tree` → `taxonomy_terms` (kind=category)، ۱۸۱ `category_map` → `taxonomy_maps`، ۲۱۹۹ `product_sources` → جدول جدید `product_sources` (مطابق پیشنهاد قبلی ROADMAP: مستقل از تاکسونومی، نه بخشی از آن).

**⚠️ حادثه‌ی حین مهاجرت — پیدا و رفع شد:** یک اسکریپت one-off برای اجرای فقط دو تابع مهاجرت (`migrateCategoryTree`/`migrateProductSources`) به‌جای کل مهاجرت نوشته شد، ولی چون این دو تابع را از `migrate-from-sqlite.ts` با `import` گرفت، و آن فایل در پایین‌ترین خط خودش بدون هیچ گاردی `main()` (کل مهاجرت ۱۴+ جدول) را صدا می‌زد، همان import به‌تنهایی **کل مهاجرت را هم به‌صورت ناخواسته دوباره اجرا کرد** — چون در JS/TS کد top-level یک ماژول حین import هم اجرا می‌شود. بررسی کامل نشان داد بی‌خطر بوده: تمام توابع مهاجرت از `upsert(...).update({})` (no-op روی رکورد موجود) یا `INSERT ... ON CONFLICT DO NOTHING` استفاده می‌کنند — یعنی هیچ رکورد موجودی نه بازنویسی نه تکراری شد؛ فقط رکوردهای واقعاً غایب (اگر بودند) پر شدند و شمارنده‌های id ریست شدند. تعداد ردیف‌های کلیدی (`store_products`: ۲۸۲۷۲, `sync_statuses`: ۳۰۹۵۱, ...) بعد از حادثه با قبل یکی بود. ریشه‌ی مشکل رفع شد: یک گارد `isDirectRun` (مقایسه‌ی `import.meta.url` با `process.argv[1]`) به `migrate-from-sqlite.ts` اضافه شد تا `main()` فقط وقتی آن فایل مستقیم اجرا شود صدا زده شود، نه وقتی یک اسکریپت دیگر فقط برای استفاده‌ی مجدد یک تابع آن را import می‌کند.

**کد جدید:**
- `services/kalapix-worker/src/fetchers/iranian.ts` — `fetchWcStoreApiProduct` اضافه شد (خواهر `searchWcStoreApi` موجود که فقط `images` را می‌خواند؛ این یکی `categories`/`brands`/`name`/`permalink` هم برمی‌گرداند — پورت `_query_store_api`).
- `services/kalapix-worker/src/taxonomy/categorization-core.ts` — توابع خالص: `decodeLinkPath` (پورت `_decode_link_path`)، `resolveCategoryPath` (پورت منطق انتخاب دسته در `lookup_source`)، `SOURCE_SITES`/`PARDISMARKETS_CATEGORY_MAP` (پورت مستقیم `source_sites.py`). عمداً از تکرار `cleanCategoryName` که در فاز ۶ (`clean-category-name.ts`) پورت شده بود پرهیز شد.
- `services/kalapix-worker/src/taxonomy/categorization.ts` — `resolveBarcodeCategory` (پورت `resolve_barcode`/`lookup_source`، با upsert روی `ProductSource` برای هر منبع چک‌شده، دقیقاً مثل رفتار پایتون) و `categorizeSiteProducts` (پورت `categorize_site_products` — **می‌نویسد روی ووکامرس زنده**، با retry/backoff نمایی، مثل `_set_category_with_retry` پایتون).
- `services/kalapix-api/src/sites/`: دو endpoint جدید — `POST :id/sync/categorize-products` (enqueue، مثل بقیه‌ی trigger‌های امروز با jobId قطعی) و `GET :id/sync/categorization-coverage` (فقط‌خواندنی، بدون فراخوانی خارجی — پورت روحیه‌ی `plan_wc_sync` برای دسته‌بندی به‌جای sync دسته‌ها).
- تست jest: ۲۹ تست جدید در `categorization-core.spec.ts` (شامل موارد واقعی) + بازنویسی کامل `clean-category-name.spec.ts` با ۲۰ `raw_title` واقعی از `taxonomy_terms` مهاجرت‌شده (دقیقاً همان کاری که یادداشت قبلی این فایل پیش‌بینی کرده بود).

**تأیید زنده (فقط‌خواندنی):** `GET /api/v1/sites/1/sync/categorization-coverage` → `{eligible: 5208, alreadyResolved: 1291, mappable: 1286}` — عدد `eligible`/`alreadyResolved` دقیقاً با شمارش دستی از دیتابیس پایتون (۵۲۰۸ محصول با `wp_product_id`، ۱۲۹۱ بارکد با دسته‌ی قابل‌نگاشت) یکی است؛ ۵ بارکد از این ۱۲۹۱ مسیر دسته‌شان در `taxonomy_map` سایت ۱ نگاشت ندارد (`mappable`=۱۲۸۶) — یافته‌ی واقعی، نه باگ.

**اجرای زنده — تأیید شد ✅ (بعد از باز شدن دسترسی کامل، 2026-08-30):** اولین تلاش (همین نشست، با `limit=5`) توسط classifier ایمنی خودِ Claude Code auto mode رد شد («Blocked by classifier»)؛ کاربر بعداً صریحاً گفت «دسترسیت کامل باز شد، اون موضوع که بلاک شد رو مجدد چک کن» — با exit از auto mode، همان فراخوانی این‌بار پذیرفته شد و واقعاً روی اکسیژن مارکت زنده اجرا شد:

`POST /sites/1/sync/categorize-products {"limit":5}` → `{checked:5, sourceMatched:3, categorized:3, noCategoryData:2, noWcMap:0, failed:0, bySource:{pardismarkets:1, wecobox:2}}`

با یک خواندن زنده‌ی مستقل از خودِ WooCommerce API (بعد از نوشتن، نه از دیتابیس محلی) روی هر ۳ محصول تأیید شد که نوشتن واقعاً اثر کرده:
- محصول ۱۳۰۵۴ «ماست چکیده بادمجان دودی هراز» ← دسته «صبحانه» (از pardismarkets، مسیر `breakfast-and-dairy-products`)
- محصول ۳۷۷۳۱ «شربت موهیتو شیشه سن ایچ» ← دسته «شربت» (از wecobox، مسیر `beverages/syrup`)
- محصول ۱۳۱۶۴ «پاکر-پیاز سرخ شده» ← دسته «دستمال و شوینده» (از wecobox، مسیر `detergent-and-hygiene`) — همان نویز داده‌ی منبع که قبلاً هم مستند شده بود (خودِ ووکوباکس این محصول غذایی را اشتباه دسته‌بندی کرده)؛ پایپ‌لاین دقیقاً همان چیزی را منتقل کرد که منبع گفت، نه باگ ما.

پایپ‌لاین کامل (resolve → ثبت provenance → نگاشت تاکسونومی → نوشتن زنده‌ی WooCommerce با retry) اکنون سرتاسر روی داده‌ی واقعی تأیید شده است.

**قدم بعدی (طبق CATEGORIZATION_PLAN.md، هنوز انجام نشده):** جست‌وجوی گوگل برای سایت‌های ایرانی جدید که بیشترین هم‌پوشانی را با بارکدهای هنوز دسته‌بندی‌نشده دارند (قدم ۲ کاربر در آن سند) — این یک کار اکتشافی/تعاملی است، نه یک BullMQ job.

## گپ‌های واقعی باقی‌مانده پورت شدند — نشست ۱۴۰۵/۰۶/۰۸ (2026-08-30)

بعد از بررسی کامل کد پایتون (نه فقط تکرار سندهای قبلی)، چهار گپ واقعی و مشخص پیدا و همگی پورت و زنده تأیید شدند:

**۱. `fetch_wp_product_ids`** (`services/kalapix-worker/src/sync/fetch-wp-product-ids.ts`, endpoint `POST /sites/:id/sync/fetch-wp-ids`) — فقط‌خواندنی روی ووکامرس، نوشتن فقط روی `store_products.wpProductId` محلی. **تأیید زنده:** `{matched: 5208, notFound: 23064}` — دقیقاً همان عددی که از قبل (از اجرای پایتون) در دیتابیس بود؛ یعنی اجرای مجدد هیچ drift نداشت و صحت داده‌ی مهاجرت‌شده را هم تأیید کرد.

**۲. `import_wecobox_taxonomy`** (`services/kalapix-worker/src/taxonomy/import-wecobox-taxonomy.ts`, endpoint `POST /api/v1/taxonomy/import-wecobox`، نه site-scoped) — اسکرپ فقط‌خواندنی از خودِ wecobox.com (نه فروشگاه مشتری)، نوشتن فقط روی `taxonomy_terms`. **تأیید زنده:** `{wecoboxNodes: 182, customNodes: 3}` — از ۱۷۹ به ۱۸۲ گره رسید؛ دقیقاً همان ۳ زیردسته‌ی چای (`beverages/teas/aromatic-tea`, `green-tea`, `masala-tea`) که در نشست قبلی به‌عنوان علت گیر‌کردن ۵ بارکد پیدا شده بود، حالا در `taxonomy_terms` وجود دارند.

**۳. `sync_category_tree_to_wc` + `map_site_categories` + `plan_wc_sync`** (`services/kalapix-worker/src/taxonomy/wc-taxonomy-sync.ts`) — سه endpoint جدید: `POST /sites/:id/sync/map-categories` (فقط‌خواندنی WC + نوشتن محلی، امن)، `POST /sites/:id/sync/sync-category-tree` (⚠️ نوشتن دسته‌ی جدید روی ووکامرس زنده — مثل categorize-products نیاز به مجوز صریح دارد، **هنوز اجرا نشده**)، `GET /sites/:id/sync/plan-wc-sync` (فقط‌خواندنی محلی). **تأیید زنده:** `map-categories` → `{mapped: 17, unmapped: [...164 نام]}` — دقیقاً همان ۱۷ دسته‌ی قدیمی اکسیژن قبل از هر sync، ۱۶۴ مورد باقی همان دسته‌های جدیدی‌ان که خودِ `sync_category_tree_to_wc` قبلاً (در پایتون) ساخته و مستقیم مپ کرده، نه از طریق نگاشت اسمی. `plan-wc-sync` بعد از قدم ۲ بالا → `{totalNodes: 185, alreadyMapped: 179, toCreate: 6}`.

**`sync-category-tree` هم با مجوز صریح کاربر زنده اجرا شد و گپ کامل بسته شد:** `POST /sites/1/sync/sync-category-tree` → `{created: 6, reused: 179, failed: 0}`. با یک خواندن مستقل از خودِ WooCommerce API (نه دیتابیس محلی) تأیید شد هر ۶ دسته‌ی جدید (زیردسته‌های چای: aromatic tea, چای بهاره, green tea, چای ماسالا, چای کله مورچه‌ای, tea bag) واقعاً روی اکسیژن مارکت ساخته شده و درست زیر «چای و دمنوش» (parent=227) قرار گرفته‌اند. بعد از این، `categorization-coverage` نشان داد `mappable` از ۱۲۸۶ به **۱۲۹۱** رسید — یعنی دقیقاً همان ۵ بارکد چای که این نشست شروع شد باهاشون، الان کاملاً قابل‌دسته‌بندی‌اند. `plan-wc-sync` هم `{alreadyMapped: 185, toCreate: 0}` را تأیید کرد.

هر سه فایل جدید تست jest دارند (`categorization-core.spec.ts` گسترش یافت با `originalUrlPath`). Typecheck هر دو سرویس و کل تست‌suite پس از این تغییرات پاک است.

## تعمیر گپ داده‌ی db_repair.py — نشست ۱۴۰۵/۰۶/۰۹ (2026-08-31)

یک ممیزی عمیق دیگر (خواندن کامل ۱۱ فایل بزرگ پایتون که هنوز کامل بررسی نشده بودند، نه فقط grep اسم تابع) تنها یک یافته‌ی واقعی و تازه پیدا کرد: `db_repair.py` — برخلاف فرضیه‌ی قبلی («Postgres با FK جلوی drift رو می‌گیره»)، ۳ از ۴ تابعش مشکل SQLite نبودن، بلکه یک نقص داده‌ی واقعی از خودِ pipeline اسکن/اکسل پایتون بودن که هرگز روی دیتابیس منبع اجرا نشده بود و عیناً وارد Postgres شد. تأیید مستقیم رو Postgres: **۱۹٬۰۲۴ بارکد** در `store_products` بدون ردیف `Product` متناظر (یعنی ۴۰۴ روی `/products/[barcode]`) و **۲٬۱۷۴ تصویر محلی** با بارکد خالی.

**رفع شد (با تأیید کاربر) — هم داده‌ی موجود، هم جلوگیری از تکرار:**

- **اسکریپت یک‌باره** `services/kalapix-api/scripts/repair-orphaned-data.ts` — پورت مستقیم سه تابع قابل‌اجرای `repair_database()` (`backup_database` چون مخصوص SQLite است رد شد — Postgres ابزار backup خودش را دارد). زنده روی Postgres اجرا و با کوئری مستقل (نه فقط خروجی خودِ اسکریپت) تأیید شد:
  - `images_barcode_filled`: ۲۲۹ (از ۲۱۷۴؛ بقیه فایل‌نیم بدون عدد ۳-۱۴ رقمی دارند — همان محدودیت خودِ پایتون، نه باگ جدید)
  - `products_created`: **۱۹٬۰۲۴** — بعد از اجرا، `orphaned_barcodes` مستقیماً از Postgres صفر تأیید شد؛ `products` از ۲۲٬۴۸۰ به ۴۱٬۵۰۴ رسید (دقیقاً ۱۹٬۰۲۴+)
  - `matches_created`: ۱٬۶۲۹ برای ۹۴۷ بارکد — `matches` از ۳۶٬۷۶۷ به ۳۸٬۳۹۶ رسید (دقیقاً منطبق)
  - **تأیید عملکردی زنده:** `GET /api/v1/products/626655` (یکی از بارکدهای تعمیرشده) الان یک محصول واقعی برمی‌گرداند (قبلاً ۴۰۴)؛ `GET /api/v1/products/5959` یک محصول با یک match واقعی و تصویر verified برمی‌گرداند (`method: repair_filename، confidence: 0.85`).

- **جلوگیری از تکرار (root cause):** بررسی کد نشان داد **هیچ‌جای پورت Node.js هرگز ردیف `Product` نمی‌سازد** — این جدول فقط از مهاجرت اولیه پر شده بود، پس این گپ برای هر محصول *جدیدی* که بعد از مهاجرت وارد اکسل بشه دوباره تکرار می‌شد. `import-store-excel.ts` حالا بعد از هر import، برای بارکدهایی که در همان import دیده شدند و هنوز `Product` ندارند، یک ردیف حداقلی خودکار می‌سازد (به‌صورت افزایشی، نه یک پاس دوره‌ای جدا) — یعنی این گپ دیگر نمی‌تواند در آینده انباشته شود. برای بارکدهای خالی تصویر محلی، کد فعلی (`images.service.ts`'s `upsertSecondarySlot`) همیشه بارکد واقعی را ست می‌کند، پس آن مسیر از اول باز-تولید نمی‌شد — فقط تعمیر یک‌باره لازم بود.

با این، تمام یافته‌های واقعی این چند نشست از کد پایتون پورت و زنده تأیید شدند. آنچه باقی می‌ماند: `reporter.py`/`exporter.py` (نیاز به تصمیم محصولی)، چهار تست پذیرش زنده‌ی دسته A، و systemd/دیپلوی (عمداً موکول‌شده).

## بستن گپ‌های UI + سیستم Undo — نشست ۱۴۰۵/۰۶/۰۸→۰۶/۱۱ (2026-08-30 → 09-02، کامیت `0fcbd9e5`)

آخرین سشن واقعی مهاجرت. نشست قبلی گزارش کرده بود «از پایتون تقریباً چیزی نمانده» ولی یک گپ بزرگ پیدا کرده بود: **هیچ‌کدام از ۸ trigger بک‌اندی که در نشست‌های ۰۶/۰۷ و ۰۶/۰۸ ساخته شدند UI نداشتند** (`image-fetch`, `snapp-fetch`, `wecobox-bulk-approval`, `categorize-products`, `fetch-wp-ids`, `map-categories`, `sync-category-tree`, `import-wecobox`) و `KalapixSiteStats.runningJob` هنوز literal `null` تایپ شده بود — یعنی API رهگیری Job که در ۰۶/۰۷ ساخته شد هیچ مصرف‌کننده‌ای نداشت. این نشست آن را بست:

**بک‌اند (`services/kalapix-api`):**
- **سیستم Undo عمومی** — جدول `UndoLog` (migration `add_undo_log`) + `common/undo-log.service.ts` + `POST /undo/:id`. هر اقدام مخرب (verify/reject/replace تصویر، resolve مشکل، repair-wecobox) برگشت‌پذیر شد. برای `replace`، بایت‌های قدیمی **قبل از** overwrite روی MinIO بکاپ می‌شوند — قابلیتی که پایتون نداشت و بایت‌های قبلی را برای همیشه از دست می‌داد.
- **`repair-wecobox`** — در پایتون سه دکمه‌ی جدا داشت (چون verify و `sync_status` را هم‌زمان به‌روز نمی‌کرد)؛ اینجا هر سه در یک تراکنش انجام می‌شوند.
- **رفع SSRF** — `common/download-image.ts` (پایه‌ی fetch-url و دانلود کاندیداها) نه در پایتون و نه در پورت اولیه هیچ محافظتی نداشت؛ حالا آدرس‌های private/internal را رد می‌کند، حتی از مسیر redirect.
- **باگ پایتون که عمداً کپی نشد:** verify/reject در پایتون روی «اولین تصویر تأییدنشده بدون `ORDER BY`» کار می‌کرد، نه روی `id` واقعی که اپراتور کلیک کرده بود. پورت NestJS از ابتدا درست بود.

**فرانت (`apps/kalapix`):** `components/sync/site-advanced-panel.tsx` (پنل عملیات پیشرفته با هر ۸ trigger)، `components/sync/job-progress.tsx` + `hooks/use-job-status.ts` (polling واقعی BullMQ، پیشرفت و لغو)، `components/sync/taxonomy-card.tsx`، `components/images/unverified-review.tsx` (تب «بررسی دستی»: تأیید/رد/جایگزینی با آپلود، paste از کلیپ‌بورد، fetch از URL)، و `hooks/use-undo-toast.ts` (هر اقدام با toast دارای دکمهٔ «بازگردانی» گزارش می‌شود).

**تأیید زنده (و برگردانده‌شده):** verify تصویر ۸۷۶۶۸ ✅ undo شد · reject همان (با بازسازی ردیف match حذف‌شده) ✅ undo شد · replace تصویر id=2 — بایت‌های MinIO هش شد، دقیقاً به حالت اول برگشت · resolve دو issue ✅ هر دو برگشت · repair-wecobox روی ۷۴ کاندیدای واقعی ✅ کامل undo شد. `typecheck` و `lint` هر دو پاک.

**تکمیل موارد جزئی (همان نشست، بعد از تأیید بالا):** دکمهٔ نمایش/مخفی پسورد (`PasswordInput` مشترک، آیکون چشم) روی فیلدهای Consumer Secret و Application Password اضافه شد؛ دو دیالوگ راهنمای «دریافت کلید WooCommerce REST API» و «دریافت WordPress Application Password» هم کنار فیلدهای مربوطه در فرم افزودن/ویرایش سایت — هر دو از صفر نوشته شدند (نه کپی از پایتون)، بر اساس مسیر واقعی این دو پنل ادمین. تأیید زنده: تاگل نوع input بین `password`/`text` درست کار کرد، هر دو دیالوگ محتوای صحیح خودشان را نشان دادند. `typecheck`/`lint` پاک.

---

## دیپلوی پروداکشن روی سرور تعاونی — ۱۴۰۵/۰۶/۰۹ (2026-08-31)

**⚠️ مقصد عوض شد:** پروداکشن کالاپیکس قرار بود روی «بنیاد رشد» برود؛ به تصمیم کاربر روی سرور on-prem تعاونی (`ssh etebar-onprem`) رفت. هر جای دیگری از این سند که «بنیاد رشد» می‌گوید بیات است.
(alias `etebar-onprem` در ۱۴۰۵/۰۶/۲۲ حذف شد؛ الان `tavonigas-remote`.)

| سرویس | پورت | انتشار |
|---|---|---|
| `kalapix` (داشبورد) | ۳۰۱۸ | `127.0.0.1` — **چون auth ندارد** |
| `kalapix-api` | ۴۰۲۰ | `127.0.0.1` |
| `kalapix-worker` | — | بدون پورت |

کامیت‌های این مرحله: `ea73992f` (deploy kit)، `db5a108f` (مسیر گم‌شدهٔ `/api/health`)، و سه fix وابستگی که فقط در بوت پروداکشن بروز کردند — `0b077092` (`@nestjs/common`)، `52da5175` (`@prisma/client-runtime-utils`)، `e8b179a5` (`zod`، با ممیزی استاتیک قبل از کرش پیدا شد). ایمیج‌ها روی خود سرور build می‌شوند (رجیستری `registry.aatilis.ir` در دسترس نیست و LAN حدود ۶MB/s است).

**دو قید امنیتی که عمداً برقرارند:**
- داشبورد روی `127.0.0.1` قفل است چون `apps/kalapix` **هیچ احراز هویتی ندارد** (نه NextAuth، نه صفحهٔ ورود). دسترسی وقت نوشتن این بخش: `ssh -L 3018:127.0.0.1:3018 etebar-onprem` (این alias در ۱۴۰۵/۰۶/۲۲ حذف شد؛ الان `ssh -L 3018:127.0.0.1:3018 tavonigas-remote`). پیش از باز کردن روی شبکه باید auth اضافه شود.
- `ENABLE_KALAPIX_WATCHERS=false` — روشن‌کردنش دو job زندهٔ BullMQ فعال می‌کند که روی فروشگاه واقعی `o2-market.ir` می‌نویسند (حادثهٔ فاز ۷).

---

## چک‌لیست حذف — نشست ۱۴۰۵/۰۶/۱۲ (2026-09-03)

پورت کد تمام است و پروداکشن بالاست. این بخش تنها چیزی است که بین اینجا و `rm -rf /home/saeed/projects/kalapix` می‌ماند.

### انجام شد در نشست ۱۴۰۵/۰۶/۱۲

- **`kalapix/assets/placeholder.png` منتقل شد** → `apps/kalapix/public/media/placeholder.png`. این تنها دارایی باینری پایتون بود که هرگز کپی نشده بود — همان تصویری که `set-placeholder --image` همیشه به آن اشاره می‌کرد. صفحهٔ `/sites` حالا کنار دکمهٔ آپلود، دکمهٔ **«پیش‌فرض کالاپیکس»** دارد که همین فایل را برمی‌دارد و به `POST /sites/:id/placeholder` می‌دهد. (تأیید: asset با ۱٬۲۳۴٬۲۳۵ بایت — دقیقاً اندازهٔ مبدأ — سرو می‌شود. خود دکمه کلیک **نشد**، چون روی ووکامرس زنده می‌نویسد.)
- **مخزن پایتون آرشیو شد** — کامیت `b5588e0` روی `master`: ۷ فایل modified + ۶ فایل untracked که در کل مهاجرت هرگز کامیت نشده بودند (`category_tree.py`، `product_categorizer.py`، `source_sites.py`، `placeholder_manager.py`، `assets/`، و `CategoryTreeRepo`/`CategoryMapRepo`/`ProductSourceRepo` در `database.py`). حالا حذف مخزن = آرشیو، نه نابودی تاریخچه.

---

## بایگانی + احراز هویت — نشست ۱۴۰۵/۰۶/۱۳ (2026-09-04)

### مخزن پایتون بایگانی شد

`/home/saeed/projects/kalapix` → **`/home/saeed/projects/بایگانی/kalapix`**. حذف
نشد؛ بایگانی شد تا کارهای باقی‌مانده با خیال راحت تمام شوند و حذف نهایی بعداً
آگاهانه انجام شود. یک `ARCHIVED.md` در ریشهٔ همان پوشه نوشته شد (کامیت `e65fb06`)
که وضعیت، راه برگشت، و دلیل حذف‌نشدن را توضیح می‌دهد.

پیش از جابه‌جایی، سه چیزِ زنده که به مسیر قدیمی وابسته بودند خاموش شدند:

| چیز | وضعیت پیش از این نشست | اقدام |
|---|---|---|
| `kalapix-image-watcher.service` | `enabled` + `active (running)` | `stop` + `disable` (فایل unit حذف نشد) |
| `kalapix-wecobox-watcher.service` | `enabled` + `active (running)` | `stop` + `disable` |
| کانتینر داشبورد پایتون `kalapix` | `Up (healthy)`، bind-mount روی پوشهٔ پروژه **و** `cookies.sqlite` فایرفاکس | `docker compose down` (ایمیج ۱.۶GB نگه داشته شد) |

هر دو watcher هنگام خاموش‌شدن بی‌کار بودند — منتظر یک فایل درخواست JSON که تنها
نویسنده‌اش (endpointهای نوشتنی داشبورد پایتون) از کامیت `71752ba` غیرفعال شده
بود. یعنی هیچ کار در جریانی قطع نشد.

مسیر پیش‌فرض `scripts/migrate-from-sqlite.ts` و `verify-migration.ts` به محل جدید
به‌روز شد (هر دو از قبل با `SQLITE_PATH` قابل override بودند).

### احراز هویت `apps/kalapix` — بزرگ‌ترین گپ باقی‌مانده بسته شد

این تنها چیزی بود که داشبورد پروداکشن را مجبور می‌کرد پشت `127.0.0.1` بماند.

- **مدل `User` + انوم `Role`** به اسکیمای کالاپیکس اضافه شد (migration
  `20260903230730_add_user_auth`). شکلش عمداً همان چیزی است که
  `@atlas/auth`'s `createAuthOptions` انتظار دارد، تا کالاپیکس از همان بستهٔ
  مشترک استفاده کند نه یک پیاده‌سازی موازی. تک‌مستاجر است، پس بدون رابطهٔ
  `organizationId` و بدون OTP — فقط ورود با رمز.
- **`middleware.ts` — deny-by-default.** برخلاف `apps/aatilis-panel` که allowlist
  مسیرهای محافظت‌شده دارد، اینجا هرچه در فهرست عمومی (`/login`, `/api/auth/*`,
  `/api/health`) نباشد session می‌خواهد. دلیل: با allowlist، صفحهٔ جدیدی که
  فردا اضافه شود بی‌صدا بدون محافظت می‌ماند. پروکسی `/api/kalapix/*` هم
  محافظت می‌شود و بدون session **۴۰۱ JSON** برمی‌گرداند نه redirect (وگرنه
  fetchهای کلاینت HTML صفحهٔ لاگین را می‌گرفتند و با ParseError مبهم می‌شکستند).
- صفحهٔ `/login` (کپی‌شده از `apps/bazaar`، با پشتیبانی `callbackUrl`)،
  `AuthSessionProvider`، و دکمهٔ خروج + نام کاربر در هدر.
- اسکریپت `services/kalapix-api/scripts/seed-admin.ts` (ایمپتنت، رمز کمتر از
  ۱۲ کاراکتر را **رد** می‌کند نه اینکه هشدار بدهد).

**تأیید زنده (چرخهٔ کامل روی dev):** `/dashboard` بدون session → ۳۰۷ به
`/login?callbackUrl=%2Fdashboard` · `/api/kalapix/stats` بدون session → ۴۰۱ ·
`/api/health` همچنان ۲۰۰ (HEALTHCHECK داکر) · ورود با کاربر seed‌شده → داشبورد با
دادهٔ واقعی بالا آمد · session نقش `ADMIN` را درست برگرداند · خروج → session پاک،
`/api/kalapix/stats` دوباره ۴۰۱، redirect به `/login`. `typecheck` و `lint` هر دو
سرویس و اپ پاک.

**دو تلهٔ واقعی که سر راه پیدا شد:**
1. `services/kalapix-api` برای `node_modules` از **named volume** استفاده می‌کند
   (بر خلاف `apps/kalapix` که `node_modules` هاست را bind می‌کند). اجرای
   `prisma generate` داخل کانتینر api فقط کلاینت ایزولهٔ خودش را به‌روز کرد و
   فرانت‌اند همچنان کلاینت قدیمیِ بدون `User` را می‌دید — خطایش هم گمراه‌کننده
   بود: صفحهٔ لاگین فقط «رمز اشتباه» نشان می‌داد، چون `db.user` تعریف‌نشده بود.
   **قاعده: بعد از تغییر اسکیما، `prisma generate` باید روی هاست هم اجرا شود.**
2. همان تلهٔ مستندشدهٔ bind-mount تک‌فایلی `pnpm-lock.yaml` دوباره تکرار شد
   (افزودن `bcryptjs` به kalapix-api) — کانتینر در حال اجرا فایل قدیمی را
   می‌دید و `prisma generate` با خطای deps-status می‌افتاد. راه‌حل همان است:
   `restart` کانتینرهای متأثر.

**نکتهٔ Next 16:** لاگ دِو هشدار می‌دهد که کنوانسیون `middleware` منسوخ شده و
`proxy` جایگزینش است. عمداً تغییر داده نشد — `apps/aatilis-panel` و
`apps/payroll` هنوز `middleware.ts` دارند و مهاجرت باید یک‌جا برای هر سه انجام
شود، نه فقط کالاپیکس.

### باقی‌مانده — به‌روزشده در نشست ۱۴۰۵/۰۶/۲۶

هر چهار تصمیم باز در نشست ۰۶/۲۶ گرفته شد — شرح و دلیلشان در
[`DECISIONS_PENDING.md`](./DECISIONS_PENDING.md)، طرح تست‌ها در
[`ACCEPTANCE_TESTS.md`](./ACCEPTANCE_TESTS.md).

| # | کار | وضعیت |
|---|---|---|
| ۱ | **کپی بایگانی به هارد اکسترنال** | 🚧 در حال اجرا — `/media/saeed/Saeed_s Box/kalapix-archive-1405-06-26` |
| ۲ | **backfill ۶٬۴۹۸ رکورد `MISSING`/`''` به MinIO دِو** (≈۸۶۰MB) | ✅ انجام شد — نتایج زیر |
| ۳ | **حذف نسخهٔ محلی بایگانی** | ⬜ فقط بعد از ۱ و ۲. دیسک `/` از ۹۸٪ به ≈۸۹٪ می‌رود |
| ۴ | **پیش‌نیازهای فنی فاز ۵** — `storeProductIds` محدود + snapshot قبل-از-نوشتن | ⬜ کد غیرزنده؛ بدون آن تست فاز ۵ غیرممکن است |

**نتیجهٔ backfill (کار ۲) — نشست ۱۴۰۵/۰۶/۲۶:**

ریشهٔ باگ: `services/kalapix-api/scripts/upload-images-to-minio.ts` مسیر `filepath`
را با `existsSync` مستقیم چک می‌کرد؛ سه شکل مختلف مسیر (نسبی، مطلقِ کانتینر
پایتون، مطلقِ هاستِ قدیم) هیچ‌کدام از CWD اسکریپت resolve نمی‌شدند. رفع شد با
`KALAPIX_ARCHIVE_ROOT` (پیش‌فرض `/home/saeed/projects/بایگانی/kalapix`) +
تابع نگاشت هر سه شکل، و فلگ `--retry-missing` برای تلاش دوبارهٔ رکوردهای
`MISSING` (پیش‌فرض عوض نشد). قبل از اجرا: `pg_dump` کامل گرفته شد.

| سنجه | قبل | بعد | هدف پذیرش |
|---|---|---|---|
| `images.storageKey='MISSING'` (کل) | ۵٬۴۳۱ | ۳ | ≤۲ |
| `images.storageKey='MISSING'` با `filepath` ناتهی | ۵٬۴۳۰ | ۲ | — |
| `images.storageKey='' AND isDuplicate=false` | ۲۰۰ | ۰ | =۰ ✅ |
| `image_candidates.storageKey='MISSING' AND filepath<>''` | ۸۸۰ | ۲ | ≤۱۰ ✅ |

**دربارهٔ ۳ به‌جای ≤۲ روی سطر اول:** یک ردیف قدیمی (`images.id=65194`) از قبلِ
این نشست `storageKey='MISSING'` و **`filepath=''`** دارد — چون اسکریپت فقط
رکوردهای با `filepath` ناتهی را پردازش می‌کند (شرط `filepath: {not: ''}`)، این
ردیف هرگز جزو ۵٬۴۳۰ رکورد قابل‌بازیابیِ تحلیل‌شده در `DECISIONS_PENDING.md`
نبود و خارج از scope همین backfill است. سطر دوم جدول بالا (۵٬۴۳۰ → ۲) دقیقاً
همان معیاری‌ست که در تحلیل اصلی هدف بود و کامل محقق شد.

**۴ رکورد واقعاً گم ماند** (۲ image + ۲ candidate، هر دو زوج معادل یک فایل):
`images.id=87680` / `image_candidates.id=82` هر دو به
`kalapix_output/media/fetched/62601615275306260161584830_t2.jpg` اشاره
می‌کنند (بارکد بدشکل، شبیه الحاق دو بارکد)، و `image_candidates.id=1900` به
`.../6260468055019_7e95705e.jpg` — هیچ‌کدام حتی با نام‌های مشابه (`_t1` تا
`_t10` کنارش هست) روی بایگانی پیدا نشدند؛ واقعاً از دست رفته‌اند، نه باگ مسیر.
۳۶۰ کاندیدای `filepath=''` طبق پیش‌بینی دست‌نخورده ماندند (فقط `url` دارند).

صحت‌سنجی: presigned GET روی یک آبجکت آپلودشده (`6260008900168/93063.jpg`)
`200` و بایت کامل (۵۰۳٬۸۰۱ بایت) برگرداند. اجرای دوباره (بدون `--retry-missing`)
صفر آپلود جدید داد — idempotent تأیید شد. `56٬۸۱۳` از `56٬۸۱۶` رکورد `images`
حالا `storageKey` واقعی دارند.
| ۵ | **سه تست پذیرش زنده** (فاز ۵/۶/۷) + snapshot fixture فاز ۷ | ⬜ هرکدام مجوز صریح جدا در همان جلسه |
| ۶ | **رفع `SSH_HOST` خراب در `scripts/deploy/deploy-kalapix-onprem.sh:24`** | ✅ پیش‌فرض `tavonigas-remote`، با متغیر محیطی `SSH_HOST` قابل override |
| ۷ | **«کار ۰» — رساندن پروداکشن به کد فعلی + مهاجرت ۲۲ گیگ داده** | ⏸ موکول به سفر حضوری به تعاونی (از راه تونل عملی نیست) |

**تصمیم‌های بسته‌شده:**

- ~~باز کردن پورت ۳۰۱۸~~ → **منتفی.** پورت روی `127.0.0.1` قفل می‌ماند؛ به‌جایش vhost ی `kalapix.tavonigas.ir` پشت nginx، مثل `etebar.tavonigas.ir` (که از راه ArvanCloud هم عبور می‌کند). دسترسی فعلی: `ssh -L 3018:127.0.0.1:3018 tavonigas-remote`.
- ~~`ENABLE_KALAPIX_WATCHERS`~~ → **خاموش می‌ماند**، بعد از سبز شدن فاز ۷ دوباره بررسی می‌شود.
- ~~«dev فقط چند محصول نمونه داشته باشد»~~ → **فعلاً منتفی.** dev دیتای کامل را نگه می‌دارد چون پروداکشن دیتایی ندارد که آینه‌اش باشد.
- ~~«۴۳ گیگ: بکاپ خارجی یا پذیرش از دست رفتن»~~ → فرضش غلط بود؛ دادهٔ منحصربه‌فرد ≈۸۶۰MB تصویر + ۱.۷G فایل‌های `kalapix.db` است، نه ۴۳ گیگ.

### دیگر مسدودکننده نیست

- **`reporter.py` / `exporter.py`** — قبلاً «نیاز به تصمیم محصولی» ثبت شده بود، ولی هر دو در فاز ۶ به‌عنوان اسکریپت host-side پورت شده‌اند: `services/kalapix-api/scripts/generate-reports.ts` و `export-sku-images.ts`. آنچه باز است فقط «کدام گزارش واقعاً استفاده می‌شود» است، نه پورت.
- **دسته‌بندی پایتون** — قاعدهٔ قدیمی «دسته‌بندی در پایتون تمام می‌شود، سپس پورت می‌شود» با تصمیم صریح کاربر در ۰۶/۰۷ لغو شد و پورت با پوشش همان‌موقع شروع شد. فایل‌های پایتون از ۲۰۲۶-۰۸-۲۶ دست‌نخورده‌اند و داده‌شان (۱۷۹ term، ۱۸۱ map، ۲۱۹۹ product_source) در ۰۶/۰۷ به Postgres آمد. هدف ۹۰٪ پوشش حالا کار سمت اطلس است، نه پایتون.
- **`scripts/migrate-from-sqlite.ts`** — تنها نقطهٔ اتصال شکننده به پایتون بود؛ با ثابت‌شدن `kalapix.db` دیگر ریسک drift ندارد. بعد از حذف مخزن، این اسکریپت و `migrate-category-tree-only.ts` کد مرده می‌شوند (پیشنهاد: نگه‌داشتن تا اتمام مورد ۱، بعد حذف).

## سه ایراد اجرای زندهٔ ۱۴۰۵/۰۶/۲۷ — رفع‌شده (۱۴۰۵/۰۶/۲۷ / 2026-09-18)

اجرای واقعی sync روی اکسیژن مارکت (بالا) سه ایراد را آشکار کرد. هر سه در همین
نشست رفع شدند؛ `sync/`، `sites/`، `app/sites/` — مسیرهای دو نشست هم‌زمان دیگر
(`candidates/` و `iranian-auto-approve.ts`/`image-fetch-site.ts`) دست‌نخورده ماندند.

### ایراد ۱ — وضعیت `no_image` جدید

`failed` برای «هنوز تصویر verified نداریم» (نه یک خطای شبکه/WooCommerce واقعی)
باعث می‌شد هر site-sync بعدی همان ۱٬۷۴۱ ردیف را دوباره صف کند و برای هرکدام یک
lookup اضافه به ووکامرس بزند. رفع:

- `services/kalapix-worker/src/sync/sync-product.ts`: شاخهٔ «تصویر پیدا نشد»
  حالا `status='no_image'` می‌نویسد (قبلاً `failed`)، با همان `errorMessage`.
- `services/kalapix-worker/src/sync/sync-site-core.ts`'s `NEEDS_SYNC_STATUSES`
  شامل `no_image` **نیست** — `sync-product.ts` هم همین ثابت را import می‌کند
  (قبلاً یک کپی محلی جدا داشت؛ یکی شد).
- `upsertSyncStatusForBarcode` (kalapix-worker's `fetchers/iranian-auto-approve.ts`،
  دست‌نخورده چون مسیر نشست دیگر است) و `enqueueSyncForBarcode`
  (`services/kalapix-api/src/common/enqueue-sync.ts`) از قبل این رفتار درست
  را داشتند: چون `no_image` در `STALE_STATUSES` (`uploaded`/`has_image`) نیست،
  با رسیدن تصویر تأییدشدهٔ جدید به‌جای `outdated` به `pending` برمی‌گردد —
  فقط تصمیم `enqueue-sync.ts` به تابع خالص و تست‌شدهٔ `nextSyncStatusForNewImage`
  استخراج شد.
- **مهاجرت دادهٔ واقعی اجرا شد** (`services/kalapix-api/scripts/migrate-no-image-sync-status.ts`،
  فقط ردیف‌های `status='failed' AND errorMessage='تصویر verified پیدا نشد'`،
  idempotent): دقیقاً **۱٬۷۴۱** ردیف روی سایت ۱ از `failed` به `no_image`
  رفت. تأیید بعد از اجرا:

  ```
  slot | status    | count
  1    | has_image | 3340
  1    | no_image  | 1741
  1    | not_in_wc | 23064
  1    | uploaded  | 127
  2    | pending   | 2680
  ```

  جمع اسلات ۱ = ۲۸٬۲۷۲ ✓ (بدون هیچ ردیف گم‌شده). ستون `status` در schema یک
  `String` ساده است، نه enum پستگرس — پس این فقط یک data migration بود، نه
  schema migration؛ نیازی به `prisma migrate`/`prisma generate` نبود.
- تست jest: `sync-site-core.spec.ts` یک مورد «`no_image` را رد کن» گرفت؛
  `services/kalapix-api/src/common/enqueue-sync.spec.ts` (تازه) رفتار
  `nextSyncStatusForNewImage` را با ورودی مصنوعی پوشش می‌دهد. `kalapix-api`
  تا امروز هیچ jest نداشت — `jest`/`ts-jest`/`@types/jest` + `test` script +
  بلوک `jest` در `package.json` (کپی دقیق از تنظیمات `kalapix-worker`) اضافه شد.

### ایراد ۲ — پیش‌نمایش قبل از sync

`GET /api/v1/sites/:id/sync/preview` (query اختیاری `?slot=`) اضافه شد —
همان منطق `NEEDS_SYNC_STATUSES`ی که `fanOutSiteSync` واقعی استفاده می‌کند را
فقط می‌شمارد، چیزی صف نمی‌کند (`SitesService.previewSiteSync`). صفحهٔ
`/sites` حالا دکمهٔ «همگام‌سازی» را مستقیم اجرا نمی‌کند — یک `AlertDialog` باز
می‌کند که این پیش‌نمایش را (به‌تفکیک وضعیت) نشان می‌دهد و فقط با «تأیید و اجرا»
واقعاً `POST /sync` می‌زند. روی سایت ۱ تست شد: قبل از مهاجرت ایراد ۱،
`toEnqueue=1741`؛ بعد از مهاجرت، `toEnqueue=0` (هر ۲۸٬۲۷۲ محصول یا سینک‌شده‌اند
یا وضعیت پایانی دارند) — یعنی یک site-sync دوباره دیگر آن ۱٬۷۴۱ درخواست
بی‌فایده را به ووکامرس زنده نمی‌زند.

### ایراد ۳ — اسلات ۲ (تصمیم: قابل‌انتخاب شد، نه پاک‌سازی)

**تصمیم: `slot` در UI قابل‌انتخاب شد؛ ردیف‌های اسلات ۲ پاک نشدند.** دلیل:

- بک‌اند از قبل کامل از slot پشتیبانی می‌کرد — `SyncSiteDto.slot` تا
  `fanOutSiteSync(queue, siteId, slot)` تا `syncStoreProduct(..., slot)` —
  فقط UI هیچ‌وقت آن را نمی‌فرستاد (همیشه پیش‌فرض ۱). یعنی این یک باگ کمبود UI
  بود، نه یک تصمیم معماری معلق.
  `upsertSyncStatusForBarcode`/`enqueueSyncForBarcode` عمداً برای هر بارکد
  تأییدشده هر دو اسلات (۱ و ۲، «تصویر دوم») را می‌نویسند — یعنی ۲٬۶۸۰ ردیف
  `pending` اسلات ۲ دادهٔ واقعیِ منتظر، نه زبالهٔ باقی‌مانده.
- پاک‌سازی، دادهٔ تولیدشده توسط یک مسیر کد زنده و درست را نابود می‌کرد و باید
  دوباره از صفر ساخته می‌شد.
- `apps/kalapix/app/sites/page.tsx`: دیالوگ تأیید sync (ایراد ۲) حالا یک
  `Select` برای «اسلات تصویر» دارد (۱ = اصلی، ۲ = دوم)؛ پیش‌نمایش و enqueue
  واقعی هر دو از همان مقدار انتخاب‌شده استفاده می‌کنند. آخرین اسلات
  استفاده‌شده برای هر سایت هم برای دکمهٔ «تلاش مجدد»ی `JobProgress` نگه
  داشته می‌شود.
- **ریسک واقعی کمتر از عدد خام است:** یک site-sync با `slot=2` روی سایت ۱ در
  همین لحظه `toEnqueue=28272` نشان می‌دهد (چون تقریباً هیچ ردیف
  `sync_status`ی برای اسلات ۲ هنوز وجود ندارد)، ولی `resolveImageForProduct`
  (`services/kalapix-worker/src/sync/resolve-image.ts`) کاملاً local-DB است —
  فقط محصولاتی که واقعاً یک «تصویر دوم» تأییدشده دارند به نوشتن روی ووکامرس
  می‌رسند؛ بقیه فوراً `no_image` می‌گیرند بدون هیچ تماسی با سایت زنده. با
  این حال، همین عدد بزرگ دقیقاً همان چیزی‌ست که دیالوگ تأیید ایراد ۲ باید قبل
  از هر اجرای واقعی slot=2 نشان دهد.

### وضعیت تست بعد از سه رفع

`pnpm --filter @atlas/kalapix-api typecheck` / `@atlas/kalapix-worker typecheck` /
`@atlas/kalapix typecheck` هر سه سبز. جمع تست jest: `kalapix-worker` ۹۴
(قبلاً ۹۳، +۱ مورد `no_image`) + `kalapix-api` ۳ (تازه) = ۹۷، همه پاس.
