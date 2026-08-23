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
| **۶** | Pipeline محلی | ⏳ | — | — |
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

## نکته‌های جاری (هدف متحرک)

- دسته‌بندی هنوز در کالاپیکس Python در حال توسعه است. اگر `category_tree` جدید اضافه شد، `scripts/migrate-from-sqlite.ts` باید به‌روز شود — این تنها نقطه‌ی اتصال شکننده است.
- `category_tree` در بکاپ فعلی (مرجع مهاجرت) هنوز وجود ندارد — اسکریپت گرایسفول handle می‌کند.
