# AI Print Platform — FINAL MVP TASKS

> بررسی یکپارچگی backend / frontend / plugin و نقشه‌ی راه رسیدن به MVP قابل استفاده
> تهیه: بازبینی کامل کد | تاریخ: ۱۴۰۵/۰۴/۱۰ (2026-07-01)
> مرجع قوانین فرانت: [`docs/core/AGENT_TEMPLATE.md`](../../core/AGENT_TEMPLATE.md) — مرجع کامل: `docs/core/TEMPLATE.md`
> مرجع migration: [`docs/etebar/DATABASE_MIGRATIONS.md`](../../etebar/DATABASE_MIGRATIONS.md)

---

## ۰) خلاصه‌ی مدیریتی

پلتفرم از نظر **زیرساخت** (Docker، صف BullMQ، pipeline تصویر، fallback پرووایدر، schema، deploy) سالم و پایدار است. اما بعد از افزودن قابلیت‌های اخیر (Tenant UI، Provider Settings، Model Tier، Default Provider)، پروژه از نظر **یکدستی** هم در ظاهر (frontend) و هم در منطق (backend/plugin) دچار ناهماهنگی شده. مهم‌ترین شکاف، **اتصال واقعی ووکامرس** است که برخلاف تصور، به‌صورت native پیاده نشده و فقط یک فرم شورت‌کد آزمایشی موجود است.

### تصمیمات تأییدشده (مبنای این سند)
| # | تصمیم | انتخاب |
|---|-------|--------|
| ۱ | اتصال ووکامرس | **ادغام native کامل** (محصول → انتخاب ساده/حرفه‌ای → پرداخت → واترمارک → دانلود HQ در ادمین) |
| ۲ | معماری داشبورد | **همه‌چیز از NestJS API** (حذف Server Action‌های مستقیم-Prisma) |
| ۳ | کلید API پرووایدرها | **رمزنگاری at-rest** (AES-256-GCM) |
| ۴ | یکدست‌سازی frontend | **کامل طبق AGENT_TEMPLATE** (کپی از Metronic، DataGrid، جلالی، حذف layout تکراری) |

---

## ۰.۵) راهنمای اجرا برای Agent — ⚠️ اول این را بخوان

> این سند برای اجرای **تک‌تسکی در session‌های جداگانه** طراحی شده. هر session سرد شروع می‌شود و این مکالمه را ندارد؛ پس فقط به همین فایل + مراجع لینک‌شده تکیه کن.

### قواعد کار در هر session
1. **یک تسک در هر session.** از بالای فاز جاری، اولین آیتم `- [ ]` تیک‌نخورده را بردار. **ترتیب فازها و وابستگی‌ها (بخش ۷) را رعایت کن** — مثلاً F1-4 به B2-1 وابسته است.
2. قبل از شروع، فایل‌های مرتبط را بخوان و **الگوی موجود را تقلید کن** (نام‌گذاری، ساختار، سبک کامنت). چیزی را بازنویسی/حذف نکن مگر تسک صریحاً بگوید.
3. بعد از پیاده‌سازی، **Definition of Done** همان نوع تسک (پایین) را کامل کن.
4. آیتم را در همین فایل به `- [x]` تغییر بده و یک خط کوتاه یادداشت نتیجه اگر لازم بود.
5. commit با الگوی مخزن: `feat(ai-print): ...` یا `fix(ai-print): ...`. اگر روی `main` هستی، اول branch بزن.
6. اگر تسک مبهم است یا به تصمیم کاربر نیاز دارد، **همان‌جا بپرس و متوقف شو** — حدس نزن.

### ⛔ گاردریل‌ها (نقض‌ناپذیر)
- **زیرساخت سالم را نشکن.** صف BullMQ، pipeline تصویر، Docker/deploy، fallback پرووایدر کار می‌کنند؛ فقط چیزی که تسک می‌گوید را تغییر بده.
- **کانتینر ai-print-api:** `node_modules` باید named volume باشد، هرگز host-mount؛ و کانتینر نباید به‌صورت root اجرا شود (ownership را خراب می‌کند). به `docker-compose.dev.yml` دست نزن مگر تسک بخواهد.
- **هر تغییر schema → migration idempotent** طبق [`DATABASE_MIGRATIONS.md`](../../etebar/DATABASE_MIGRATIONS.md): `IF [NOT] EXISTS`، DO block برای FK/Enum. `db push` در production ممنوع.
- **هر صفحه/کامپوننت frontend → طبق [`AGENT_TEMPLATE.md`](../../core/AGENT_TEMPLATE.md):** کپی از `vendor/metronic/` یا `apps/etebar/components/ui/`، کامنت `// Source:`، import فقط از `@/components/ui/`، بدون `style={{}}`/کلاس رنگ hardcode، تاریخ جلالی، RTL با `start/end`.
- **منبع واحد را بشکن نکن:** قیمت = `pricing.service.ts`؛ لیست سرویس/پرووایدر = `@aipp/core`؛ شکل پاسخ API = `{ success, data }`.

### نقشه‌ی فایل‌ها (کجا چه چیزی است)
| موضوع | مسیر |
|-------|------|
| Schema + migrationها | `packages/core/database/prisma/ai-print/` |
| ساخت/پردازش سفارش (API عمومی WP) | `services/ai-print-api/src/wp/wp-orders.{service,controller}.ts` |
| تنظیمات tenant/provider (API) | `services/ai-print-api/src/wp/wp-settings.{service,controller}.ts` |
| worker پردازش تصویر | `services/ai-print-api/src/jobs/job-worker.service.ts` |
| قیمت‌گذاری | `services/ai-print-api/src/pricing/pricing.service.ts` |
| احراز tenant (Bearer token) | `services/ai-print-api/src/auth/tenant-auth.guard.ts` |
| pipeline (واترمارک/CMYK/TIFF) | `packages/ai-print/image-pipeline/src/` |
| پرووایدرهای AI + fallback | `packages/ai-print/ai-providers/src/` |
| enum/type/service مشترک | `packages/ai-print/core/src/` |
| پلاگین WooCommerce | `plugins/ai-print-wp/includes/` |
| داشبورد Next.js | `apps/ai-print/app/dashboard/` |
| کامپوننت‌های UI مرجع برای کپی | `apps/etebar/components/ui/` |
| proxy فرانت→API | `apps/ai-print/app/api/aipp/[...path]/route.ts` + `lib/aipp-client.ts` |

### دستورات پرکاربرد
```bash
# اجرای dev
pnpm dev:ai-print          # داشبورد
pnpm dev:ai-print-api      # API

# پس از تغییر schema (داخل کانتینر dev)
docker exec atlas-ai-print-api-dev bash -c \
  "cd /app/packages/core/database && pnpm exec prisma migrate dev \
   --schema prisma/ai-print/schema.prisma --name <name>"
pnpm --filter @atlas/database db:generate:ai-print
docker restart atlas-ai-print-api-dev

# typecheck (الزامی قبل از اتمام هر تسک frontend/backend)
cd apps/ai-print && npx tsc --noEmit
cd services/ai-print-api && npx tsc --noEmit
```
> نکته: پورت‌ها/دامنه‌ها و جزئیات dev در [`README.md`](../README.md) و بخش ۹ سند اصلی `TASKS.md` است.

### Definition of Done بر اساس نوع تسک
- **Backend (NestJS):** `npx tsc --noEmit` پاک؛ endpoint با یک curl/تست دستی امتحان شده؛ شکل پاسخ `{ success, data }`؛ اگر schema عوض شد migration ساخته و generate شده؛ لاگ خطا ساختارمند.
- **Frontend (Next.js):** `npx tsc --noEmit` + `pnpm lint` پاک؛ کامنت `// Source:`؛ فقط `@/components/ui/`؛ تاریخ جلالی؛ RTL؛ در مرورگر رندر و بدون خطای console.
- **Plugin (WooCommerce PHP):** سازگار با HPOS؛ nonce/sanitize/escape رعایت‌شده؛ خروجی دیباگ (`<pre>`/Raw JSON) به کاربر نهایی نشتی نکند؛ روی یک سفارش تست واقعی امتحان شده.
- **Migration:** idempotent؛ اجرای مجدد بدون خطا؛ `prisma migrate status` = up to date؛ در git.

### تست دود سرتاسری (بعد از تسک‌های فاز ۱ و ۲)
زنجیره‌ی کامل باید کار کند: `upload → submit order → process (preview واترمارک) → PAID → release (HQ/TIFF) → webhook`. اگر تسک این مسیر را شکست، قبل از بستن session رفعش کن.

---

## ۰.۶) محیط تست فاز ۱ (مرجع، برای session‌های بعدی نگه‌داشته شده)

فاز ۱ (F1-1..F1-7) کامل پیاده‌سازی، تست سرتاسری (end-to-end) روی WooCommerce واقعی، و commit شده — جزئیات در چک‌لیست بخش ۲. این بخش فقط تنظیمات محیط تست را برای ارجاع بعدی نگه می‌دارد:

- WordPress: `http://localhost:8090` (کانتینر `atlas-wordpress-dev`)، ادمین: `admin`/`admin`.
- `woocommerce_coming_soon` روی `no` تنظیم شده (پیش‌فرض `yes` بود و storefront را پشت "Coming Soon" مخفی می‌کرد).
- درگاه پرداخت **bacs** فعال است (تنها درگاه enabled؛ به‌صورت پیش‌فرض `on-hold` می‌گذارد و `payment_complete()` صدا نمی‌زند — شبیه‌سازی پرداخت واقعی نیازمند فراخوانی دستی `payment_complete()`).
- تننت پیش‌فرض API (`slug=default`, `apiToken=dev-token-default`): `webhookUrl=http://wordpress:80/wp-json/aipp/v1/webhook`، و `wp_option aipp_webhook_secret` روی WP برابر با `webhookSecret` واقعی تننت (`webhook-default`) هماهنگ شده.
- محصول تست: **Product ID 13** («چاپ عکس هوشمند - تست»)، `_aipp_enabled=yes`. سفارش تست کامل: **WC Order #15**.
- **این WooCommerce از Cart & Checkout Blocks استفاده می‌کند** — برای تست چک‌اوت برنامه‌نویسی‌شده از REST Store API استفاده کن، نه فرم HTML کلاسیک:
  ```bash
  curl -s -b cookies.txt -c cookies.txt "http://localhost:8090/index.php?rest_route=/wc/store/v1/cart"
  # Nonce از هدر پاسخ "Nonce:" گرفته می‌شود و باید در درخواست بعدی
  # به‌عنوان هدر "Nonce" فرستاده شود (نه querystring).
  curl -s -b cookies.txt -c cookies.txt -X POST \
    "http://localhost:8090/index.php?rest_route=/wc/store/v1/checkout" \
    -H "Content-Type: application/json" -H "Nonce: <nonce>" \
    -d '{"billing_address": {...}, "shipping_address": {...}, "payment_method": "bacs"}'
  ```
- `docker-compose.dev.yml` یک تغییر uncommitted دارد (`wordpress` image از `6.9.1-php8.3-apache` به `7.0-php8.3-apache`) — تغییر کاربر برای نصب WooCommerce، ربطی به کد پلاگین ندارد؛ commit جدا یا دست‌نخورده رها شود.

---

## ۱) یافته‌های بحرانی (Root-cause‌ها)

### 🔴 C-1 — اتصال ووکامرس اصلاً native نیست
- `plugins/ai-print-wp/includes/Frontend/OrderForm.php` یک **فرم شورت‌کد مستقل** است که مستقیماً روی POST به API سفارش می‌زند؛ هیچ ربطی به محصول/سبد/checkout/پرداخت ووکامرس ندارد.
- `plugins/ai-print-wp/includes/WooCommerce/Hooks.php` روی `woocommerce_payment_complete` تابع `releaseOrder` را صدا می‌زند که متای `_aipp_order_id` را می‌خواند — **اما هیچ جای کد این متا ست نمی‌شود.** یعنی زنجیره‌ی پرداخت→release در عمل قطع است.
- انتخاب «ساده/حرفه‌ای» (`modelTier`) در **هیچ‌کدام** از فرم WP یا صفحه‌ی `orders/new` داشبورد وجود ندارد؛ فقط backend آن را می‌فهمد.
- نمایش واترمارک فقط از طریق شورت‌کد `[aipp_preview_gallery order_id=...]` با ورود دستی order_id ممکن است؛ به thank-you page یا صفحه سفارش وصل نیست.
- دانلود HQ برای ادمین از صفحه‌ی سفارش ووکامرس **وجود ندارد** (فقط پاسخ release در متای `_aipp_release_response` ذخیره می‌شود، بدون UI).

### 🔴 C-2 — ماشین وضعیت سفارش ناقص است
- Enum `OrderStatus` شامل `PAID` و `COMPLETED` است اما این دو مقدار **در کل کدبیس هرگز ست نمی‌شوند** (بررسی‌شده).
- فلوی واقعی: `PENDING → PROCESSING → PREVIEW_READY → PRINT_READY`. مرحله‌ی «پرداخت» در وضعیت سفارش منعکس نمی‌شود و `releaseHq` مستقیم `PRINT_READY` می‌گذارد. این با مدل کسب‌وکار (نمایش واترمارک قبل از پرداخت، HQ بعد از پرداخت) هم‌راستا نیست.

### 🔴 C-3 — دو معماری موازی برای یک داده
- صفحات tenant در داشبورد (`app/dashboard/tenants/actions/*.ts`) با **Server Action + Prisma مستقیم** (`@/lib/db`) روی DB می‌نویسند.
- همان داده از مسیر **NestJS API** (`services/ai-print-api/src/wp/wp-settings.service.ts`) هم نوشته می‌شود.
- نتیجه: دو مسیر نوشتن، دو نقطه‌ی اعتبارسنجی/رمزنگاری، ریسک واگرایی. (تصمیم: همه از API.)

### 🔴 C-4 — کلید API پرووایدر به‌صورت plaintext ذخیره می‌شود
- schema می‌گوید «apiKey رمزنگاری‌شده در DB» اما هم `provider.actions.ts` و هم `wp-settings.service.ts` مقدار خام را ذخیره می‌کنند. تناقض مستند با پیاده‌سازی.

### 🟠 C-5 — ناسازگاری فهرست پرووایدرها در سه نقطه
- پرووایدرهای واقعی: فقط `openai` | `gemini` | `gapgpt` (`fallback.service.ts`).
- `orders/new/page.tsx` گزینه‌های `standard`/`economic` دارد (پرووایدر واقعی نیستند → به ترتیب پیش‌فرض fallback می‌افتند).
- `OrderForm.php` گزینه‌های `gapgpt/standard/economic/openai/gemini`.
- `provider-catalog.ts` (منبع درست) با این‌ها هماهنگ نیست. باید یک منبع حقیقت واحد شود.

### 🟠 C-6 — `tenantModels` در GapGPT اعمال نمی‌شود
- `job-worker.service.ts` مقدار `tenantModels` (شامل `premiumModel`) را می‌سازد و پاس می‌دهد.
- `openai.provider.ts` و `gemini.provider.ts` از آن استفاده می‌کنند، اما `gapgpt.provider.ts` مدل را از `this.model` (env) می‌خواند و `input.tenantModels` را **نادیده می‌گیرد**.
- چون `defaultProvider` تننت‌ها `gapgpt` است، عملاً انتخاب «مدل حرفه‌ای» (T-08) روی مسیر پیش‌فرض بی‌اثر است.

### 🟠 C-7 — ناهماهنگی شدید UI طبق AGENT_TEMPLATE
- `orders/new/page.tsx`: کاملاً با `<button>`/`<input>/<select>/<textarea>` خام و کلاس inline نوشته شده، بدون `Container`/`Card`/`Toolbar`، بدون کامنت `// Source:`. نقض مستقیم قوانین ۱،۵،۹.
- تاریخ‌ها در `dashboard/page`, `orders/page`, `jobs/page` با `toLocaleString('fa-IR')` / `Intl.NumberFormat` است؛ فقط `tenants/page.tsx` از `toJalali` استفاده می‌کند. نقض قانون ۷.
- جدول‌ها دستی (`<table>`) نوشته شده‌اند به‌جای `DataGrid`.
- دو پوشه‌ی موازی: `components/layout/` و `components/layouts/` (تکراری/گیج‌کننده).
- کامپوننت‌های پایه‌ی ناموجود در `apps/ai-print/components/ui/`: `select`, `table`, `data-grid*`, `textarea`, `toolbar`, `sonner`(toast), `keenicons`, `jalali-date-picker`, `file-upload` — همه در `apps/etebar` موجودند و قابل کپی.

### 🟡 C-8 — لینک شکسته و منوی ناقص
- `orders/page.tsx` به `/dashboard/orders/[id]` لینک می‌دهد اما این صفحه **وجود ندارد** → 404 (T-03).
- صفحه‌ی `orders/new` در `sidebar-menu.tsx` نیست (فقط از دکمه قابل دسترسی است).

---

## ۲) فاز ۱ — اتصال Native ووکامرس (اولویت حیاتی)

> هدف: مشتری محصول «چاپ عکس» را انتخاب کند، ویرایش AI (ساده/حرفه‌ای) بزند، پرداخت کند، واترمارک را در صفحه‌ی تکمیل سفارش و سفارش WC ببیند، و ادمین فایل HQ چاپ را از صفحه‌ی سفارش دانلود کند.

### F1-1 — افزودن گزینه‌های AI روی محصول چاپ عکس ✅
- [x] فیلدهای انتخاب سرویس‌ها + سطح ویرایش (`ساده`=standard / `حرفه‌ای`=premium) + آپلود تصویر روی صفحه‌ی محصول اضافه شد. → `ProductFields.php` (چک‌باکس `_aipp_enabled` در ادمین محصول + `woocommerce_before_add_to_cart_button`).
- [x] اعتبارسنجی: بدون آپلود تصویر/بدون انتخاب سرویس، افزودن به سبد رد می‌شود (`woocommerce_add_to_cart_validation`).
- [x] ذخیره در cart item data + نمایش در سبد/چک‌اوت (`woocommerce_get_item_data`).
- **تست شده:** روی محیط واقعی WooCommerce (محصول تست #13، صفحه‌ی بلاک‌محور)، فیلدها رندر و اعتبارسنجی/ذخیره‌سازی تأیید شد.

### F1-2 — قیمت پویا بر اساس سرویس‌ها و tier ✅
- [x] قیمت از `GET /api/v1/pricing/calculate` (با `modelTier` — پارامتر جدید اضافه‌شده به `pricing.controller.ts`) گرفته و روی cart item ست می‌شود (`woocommerce_before_calculate_totals`).
- [x] بدون hardcode مستقل سمت WP؛ منبع واحد `pricing.service.ts` است.
- **تست شده:** ۲ سرویس + premium → قیمت محاسبه‌شده در سبد **دقیقاً** ۴۲۰,۰۰۰ت = ۲۱۰,۰۰۰ (پایه) + ۱۶۰,۰۰۰ (مدل‌تایر) + ۵۰,۰۰۰ (hqFee)، منطبق با فرمول بک‌اند.

### F1-3 — ساخت سفارش AI هنگام checkout و اتصال ID ✅
- [x] روی checkout، تصویر آپلود و سفارش AIPP با `externalId={wcOrderId}-{itemId}`, `services`, `modelTier`, `inputFileId` ساخته می‌شود. → `CheckoutHandler.php`.
- [x] `_aipp_order_id`/`_aipp_order_ids` روی WC order ذخیره می‌شود (حلقه‌ی گمشده‌ی قبلی رفع شد).
- [x] داده از cart/order item meta می‌آید، نه `$_SESSION`.
- **نکته‌ی مهم پیاده‌سازی:** این WooCommerce از **Cart & Checkout Blocks** استفاده می‌کند که هوک کلاسیک `woocommerce_checkout_order_processed` را اصلاً fire نمی‌کند (به‌جایش `woocommerce_store_api_checkout_order_processed` با امضای متفاوت `($order)` نه `($orderId)`). `CheckoutHandler` روی **هر دو** هوک رجیستر شده تا با چک‌اوت کلاسیک و بلاکی کار کند.
- **تست شده:** چک‌اوت واقعی از طریق WC Store API (`/wc/store/v1/checkout`) با `payment_method=bacs`؛ سفارش WC #15 ساخته شد، `_aipp_order_id` ست شد، سفارش AIPP واقعاً در بک‌اند ایجاد و job آن تا `PREVIEW_READY` پردازش شد.

### F1-4 — release پس از پرداخت + وضعیت PAID ✅
- [x] `Hooks.php::onPaymentComplete` ابتدا `markPaid` سپس `releaseHQ` صدا می‌زند (نیازمند B2-1، قبلاً انجام شده).
- [x] پیش از پرداخت فقط PREVIEW نمایش داده می‌شود؛ لینک HQ فقط پس از `PAID`/`PRINT_READY`/`COMPLETED` (رفع باگ امنیتی زیر).
- **باگ امنیتی پیدا و رفع‌شده:** فایل `PRINT_READY` توسط worker همزمان با `PREVIEW` ساخته می‌شود (رفتار از قبل موجود)، یعنی `getOrderStatus` API همیشه presigned URL فایل HQ را برمی‌گرداند، حتی قبل از پرداخت. `PreviewGallery.php` قبل از فیکس این URL را بدون هیچ گیتی به مشتری نشان می‌داد. رفع شد: نمایش لینک HQ فقط وقتی `order.status` یکی از `PAID`/`PRINT_READY`/`COMPLETED` باشد.
- **تست شده:** روی سفارش #15 — `wc_order->payment_complete()` صدا زده شد → API سفارش را `PREVIEW_READY → PAID → PRINT_READY` برد؛ `_aipp_release_response` با presigned URL واقعی MinIO روی WC order ذخیره شد.

### F1-5 — نمایش واترمارک در thank-you و صفحه‌ی حساب ✅
- [x] هوک‌های `woocommerce_thankyou` و `woocommerce_view_order` اضافه شدند؛ پیش‌نمایش خودکار بدون شورت‌کد دستی نمایش داده می‌شود.
- [x] منطق مشترک در `PreviewGallery::renderForOrderId()`.
- [x] بلوک `<details>Raw Response</details>` حذف شد.
- **تست شده:** صفحه‌ی «سفارش دریافت شد» (`order-received`) قبل از پرداخت فقط پیش‌نمایش را نشان داد (بدون لینک HQ)؛ بعد از `payment_complete()`، همان صفحه لینک «دانلود فایل HQ» را هم نشان داد.

### F1-6 — متاباکس دانلود HQ در ادمین سفارش WC ✅
- [x] متاباکس HPOS-safe اضافه شد (`OrderMetabox.php`, `wc_get_page_screen_id('shop-order')`) — وضعیت AI order، دکمه‌ی دانلود HQ (وقتی `PAID`/`PRINT_READY`)، دکمه‌ی «تلاش مجدد release».
- [x] سازگاری HPOS در `ai-print-platform.php` با `FeaturesUtil::declare_compatibility('custom_order_tables', ...)` اعلام شد.
- **تست شده:** روی صفحه‌ی ادمین سفارش #15 (لاگین admin/admin)، متاباکس با وضعیت `PRINT_READY` و هر دو دکمه رندر شد.

### F1-7 — امنیت presigned URL چاپ ✅
- [x] رویکرد **on-demand** انتخاب شد: دکمه‌ی دانلود هر بار روی `admin-post.php` (اکشن `aipp_download_hq`) یک `releaseHQ` تازه صدا می‌زند و ریدایرکت ۳۰۲ به presigned URL تازه (TTL ۱۵ دقیقه از لحظه‌ی کلیک) می‌دهد — هرگز ذخیره/کش نمی‌شود.
- **تست شده:** با POST مستقیم به `admin-post.php` (نانس واقعی از صفحه)، ریدایرکت ۳۰۲ با امضای MinIO تازه (timestamp متفاوت از URL قبلی) دریافت شد.

**تست دود سرتاسری فاز ۱ (طبق بخش ۰.۵):** `upload → submit order (checkout) → process (PREVIEW_READY) → payment_complete → PAID → PRINT_READY (release) → لینک HQ در thank-you و متاباکس ادمین` — همه روی WooCommerce واقعی (`localhost:8090`, سفارش #15) تأیید شد. ✅

---

## ۳) فاز ۲ — یکدست‌سازی معماری Backend (همه از NestJS API)

### B2-1 — تکمیل ماشین وضعیت سفارش ✅
- [x] گذارهای معتبر تعریف و مستند شوند: `PENDING → PROCESSING → PREVIEW_READY → PAID → PRINT_READY → COMPLETED` (+ `FAILED`/`CANCELLED`). → `orders/order-status.ts` (transition map + `canTransition`)، اعمال‌شده در `OrdersService.transitionTo`.
- [x] endpoint یا رویداد `markPaid` (مصرف‌شده توسط webhook/hook پرداخت) اضافه شود. → `POST /api/v1/orders/:id/paid` + webhook رویداد `paid`.
- [x] `releaseHq` فقط از وضعیت `PAID` مجاز باشد (جلوگیری از دانلود HQ قبل از پرداخت). → بررسی وضعیت + گذار `PAID → PRINT_READY` (re-release در `PRINT_READY` مجاز).
- [x] `COMPLETED` وقتی ادمین فایل را دانلود/چاپ کرد یا سفارش WC تکمیل شد ست شود. → `POST /api/v1/orders/:id/complete`.

### B2-2 — حذف Server Action‌های مستقیم-Prisma و عبور از API ✅
- [x] endpoint‌های REST اضافه شدند (ماژول جدید `TenantsModule` در `services/ai-print-api/src/tenants/`):
  - `GET/POST /api/v1/tenants`, `GET/PATCH/DELETE /api/v1/tenants/:id`, `POST /api/v1/tenants/:id/rotate-token`
  - `GET /api/v1/tenants/:id/providers`, `PUT/DELETE /api/v1/tenants/:id/providers/:provider`
  - این روت‌ها cross-tenant هستند (لیست/CRUD روی هر tenant دلخواه) پس `TenantAuthGuard` (که هویت را از apiToken خودِ همان تننت resolve می‌کند) مناسب نبود؛ گارد جدید `AdminAuthGuard` با shared secret (`AIPP_ADMIN_TOKEN`) اضافه شد.
- [x] `app/dashboard/tenants/actions/{tenant,provider}.actions.ts` بازنویسی شدند — دیگر از `@/lib/db` استفاده نمی‌کنند. چون این فایل‌ها Server Action هستند (همیشه سمت سرور اجرا می‌شوند)، به‌جای هاپ از طریق پروکسی مرورگر (`/api/aipp/...`)، مستقیم و سرور-به-سرور به NestJS وصل می‌شوند از طریق هلپر جدید `lib/aipp-admin-client.ts` (چک `SUPER_ADMIN` + هدر `AIPP_ADMIN_TOKEN`).
- [x] `apps/ai-print/lib/db.ts` حذف شد. `tenants/[id]/page.tsx` هم که مستقیم Prisma می‌زد به `getTenant()` (از API) تبدیل شد.
- [x] بلاک‌کننده‌ی جانبی رفع شد: `lib/auth.ts` (NextAuth Adapter) هم از همان `lib/db.ts` استفاده می‌کرد؛ به یک Prisma client اختصاصی و مجزا (`lib/auth-db.ts`) منتقل شد — فقط برای احراز هویت کاربران داشبورد (User/OTP)، نه داده‌ی کسب‌وکار.
- **تست شده:** تمام endpointهای جدید با curl مستقیم (create/get/patch/rotate-token/provider PUT-GET-DELETE/tenant DELETE + رد ۴۰۱ بدون توکن/با توکن اشتباه/با توکن تننت عادی + رد ۴۰۰ برای provider نامعتبر). صفحات `dashboard/tenants` و `dashboard/tenants/[id]` با session واقعی (کوکی NextAuth) رندر و داده‌ی واقعی (Default Tenant) را نشان دادند، بدون خطا در لاگ کانتینر. `npx tsc --noEmit` هر دو سمت پاک.

### B2-3 — یک منبع حقیقت واحد برای پرووایدرها ✅
- [x] لیست پرووایدرهای مجاز از `provider-catalog.ts` / `@aipp/core` به‌عنوان مرجع واحد استفاده شود. → DTO از `Object.values(AiProvider)` (`@aipp/core`) استفاده می‌کند.
- [x] گزینه‌های `standard`/`economic` (پرووایدر جعلی) از `orders/new` و `OrderForm.php` حذف یا به provider واقعی نگاشت شوند. → حذف شد؛ `orders/new` گزینه‌ی «پیش‌فرض تننت» (خالی → `defaultProvider`) دارد.
- [x] `CreateWpOrderDto.provider` با `@IsIn([...])` محدود به مقادیر معتبر شود (الان `@IsString` باز است). → `@IsIn(ALLOWED_PROVIDERS)`.

### B2-4 — رفع C-6: اعمال tenantModels در GapGPT ✅
- [x] `gapgpt.provider.ts` مانند openai/gemini: `const model = input.tenantModels?.['gapgpt'] ?? this.model;` و استفاده در بدنه‌ی درخواست‌ها. → مدل در generation/edit/mock نخ‌کشی شد.

### B2-5 — سخت‌سازی webhook و شبکه ✅
- [x] `sendAippWebhook` جدید در `packages/core/wp/src/index.ts` اضافه شد: `AbortSignal.timeout` (پیش‌فرض ۵s) + retry با exponential backoff (پیش‌فرض ۳ تلاش)، هرگز throw نمی‌کند. `wp-orders.service.ts` و `job-worker.service.ts` هر دو از این تابع مشترک استفاده می‌کنند (حذف تکرار fetch دستی).
- [x] فرمت امضا یکسان شد: فقط hex خام بدون پیشوند (مطابق چیزی که backend همیشه می‌فرستاد). شاخه‌ی مرده‌ی `sha256=` prefix از `Receiver.php` حذف و کامنت مستندساز اضافه شد.
- [x] هنگام شکست webhook (بعد از همه‌ی تلاش‌ها)، `Logger.error` ساختارمند با `webhookUrl`, `event`, `orderId`, `attempts`, `error` ثبت می‌شود.
- **تست شده:** سیگنیچر معتبر روی WP dev واقعی (`localhost:8090/wp-json/aipp/v1/webhook`) → `{success:true}`؛ سیگنیچر نامعتبر → ۴۰۱؛ retry/backoff/timeout با URL غیرقابل‌دسترس تست شد (۲ تلاش، بدون throw، `error` گزارش شد). `npx tsc --noEmit` سرویس API پاک.

### B2-6 — یکدستی envelope پاسخ API ✅
- [x] همه‌ی endpointهای باقی‌مانده‌ی خارج از الگو به `{ success, data }` تبدیل شدند: `wp-orders.service.ts` (۷ متد: upload/submit/status/markPaid/markCompleted/releaseHq)، `wp-settings.service.ts` (۲ متد)، `pricing.controller.ts`. (تصمیم به interceptor سراسری داده نشد چون بعضی مصرف‌کننده‌ها — مثل PHP plugin — به شکل فعلی هر پاسخ وابسته بودند؛ تغییر دستی و هم‌زمان با آپدیت مصرف‌کننده‌ها امن‌تر بود.)
- [x] `plugins/ai-print-wp/includes/Api/Client.php::normalizeResponse` اصلاح شد تا `data` واقعیِ backend را باز کند (به‌جای wrap کردن کل بدنه‌ی HTTP) — همه‌ی call siteها (`CheckoutHandler`, `OrderMetabox`, `PreviewGallery`, `OrderForm`) بدون تغییر با شکل جدید کار می‌کنند چون از قبل انتظار `$x['data']['field']` را داشتند.
- [x] رفع nesting دوگانه‌ی قیمت در `ProductFields.php`: `$result['data']['result']['totalPrice']` → `$result['data']['totalPrice']`.
- [x] `apps/ai-print/lib/aipp-types.ts`: `AippOrderSubmit`/`AippUploadResponse`/`AippOrderStatus` با `ApiEnvelope<T>` (الگوی از قبل موجود در dashboard) بازتعریف شدند؛ `orders/new/page.tsx` مطابق آن به‌روزرسانی شد.
- **تست شده:** هر ۶ endpoint (`pricing/calculate`, `orders/upload`, `orders` POST, `orders/:id` GET, `orders/:id/paid`, `orders/:id/release`) با curl مستقیم روی tenant واقعی (`default`, `dev-token-default`) — همگی `{success, data:{...}}` برگرداندند. `php -l` روی Client.php/ProductFields.php پاک. `npx tsc --noEmit` هر دو سمت (API + dashboard) پاک. **محدودیت:** رندر مرورگری صفحه‌ی `orders/new` تست نشد چون هیچ کاربر داشبوردی seed نشده (جدول `User` خالی) و OTP login نیازمند راه‌اندازی جداگانه است؛ صحت از طریق تطابق دقیق شکل JSON واقعی API با تایپ‌های به‌روزشده و `tsc` تأیید شد، نه رندر واقعی.

---

## ۴) فاز ۳ — یکدست‌سازی Frontend طبق AGENT_TEMPLATE

> ⚠️ **وابستگی داخلی فاز:** ابتدا **FE3-1** (کپی کامپوننت‌های پایه) انجام شود. تسک‌های FE3-2 / FE3-3 / FE3-4 به کامپوننت‌هایی که FE3-1 می‌آورد (`Select`, `Textarea`, `Toolbar`, `DataGrid`, `sonner`, `jalali-date-picker`) نیاز دارند. اگر FE3-1 هنوز `- [ ]` است، سراغ بقیه‌ی FE3 نرو.

### FE3-1 — انتقال کامپوننت‌های پایه‌ی ناموجود از `apps/etebar` ✅
- [x] کپی (با کامنت `// Source:`) از `apps/etebar/components/ui/`: `select`, `table`, `data-grid*`, `textarea`, `sonner`, `keenicons` (+`keenicons-types`), `jalali-date-picker`, `file-upload`, و وابستگی‌های لازم‌شان: `popover`, `separator`, `skeleton`, `tooltip`, `command` (برای فیلتر ستون `data-grid-column-filter`). هوک `use-file-upload` هم به `hooks/` کپی شد.
- [x] `Toaster` در `app/layout.tsx` از رپر تم‌دار `@/components/ui/sonner` استفاده می‌کند (به‌جای import مستقیم از `sonner`). بلوک خطای دستی (`Alert` state-based) در `tenants/components/tenant-add-dialog.tsx` با `toast.error(...)` جایگزین شد.
- **نکته:** dependency‌های جدید (`@radix-ui/react-select/-tooltip/-separator/-popover`, `@tanstack/react-table`, `@dnd-kit/*`, `next-themes`, `cmdk`) همگی از قبل در `package.json` ریشه (`workspace root`) موجود و hoisted بودند؛ نیازی به افزودن دستی به `apps/ai-print/package.json` نبود.
- **تست شده:** `npx tsc --noEmit` پاک. سرور dev با `.env.local` موقت (DB/`ai-print-api` واقعی از طریق پورت‌های host) بالا آمد؛ صفحه‌ی `/login` با `Toaster` جدید بدون خطای console رندر شد. ورود واقعی تست نشد چون DB dev کاربر داشبورد seed‌شده ندارد (پیام «کاربر یافت نشد» — محدودیت شناخته‌شده‌ی محیط، مثل B2-6).
- `pnpm lint` (`next lint`) در این پروژه اصلاً `eslint.config.*` ندارد و از قبل شکسته است — مشکل زیرساختی preexisting، خارج از scope این تسک.

### FE3-2 — بازنویسی `orders/new/page.tsx` طبق تمپلیت ✅
> پیش‌نیاز: FE3-1 (نیازمند `Select`, `Textarea`, `Toolbar`).
- [x] استفاده از `Container` + `Toolbar` + `Card`/`CardContent`.
- [x] `<input>/<select>/<textarea>/<button>` خام → `Input`/`Select`/`Textarea`/`Button`.
- [x] افزودن انتخاب **سطح ویرایش (ساده/حرفه‌ای = modelTier)** — گزینه‌ی جدید `Select` با مقادیر `standard`/`premium`، پیش‌فرض `standard`، در بدنه‌ی POST `/orders` به‌عنوان `modelTier` ارسال می‌شود (فیلد از قبل در `CreateOrderDto.modelTier` پشتیبانی می‌شد، فقط در UI غایب بود).
- [x] حذف کلاس‌های inline بی‌ضابطه؛ رنگ‌ها از design token (کارت‌ها/دکمه‌ها/اینپوت‌ها همگی از `@/components/ui/*`).
- [x] کامنت `// Source: vendor/metronic/...` بالای فایل.
- [x] `error` state با `toast.error(...)` (sonner) جایگزین شد؛ بلوک Alert دستی حذف شد.
- **تست شده:** `npx tsc --noEmit` پاک. رندر مرورگری واقعی: `next dev` جدا در همین worktree با `.env.local` موقت (DB/`ai-print-api` از پورت‌های host-exposed، `prisma generate` برای schema `ai-print` اجرا شد) + یک کاربر تست (`09000000000`/`123456`, نقش `SUPER_ADMIN`) مستقیماً در DB dev ساخته شد چون هیچ کاربری seed نشده بود (محدودیت قبلاً مستند در FE3-1/B2-6). صفحه‌ی `/dashboard/orders/new` با layout جدید (Toolbar/Container/Card) بدون خطای console رندر شد؛ Select پرووایدر باز و مقدار انتخاب شد؛ فیلد «سطح ویرایش» به‌درستی نمایش داده شد.

### FE3-3 — جلالی‌سازی همه‌ی تاریخ‌ها ✅
- [x] در `orders/page.tsx`, `jobs/page.tsx` جایگزینی `toLocaleString('fa-IR')` با `toJalaliDateTime` از `@atlas/persian-date`. (اعداد پول `Intl.NumberFormat('fa-IR')` ماندند.) `dashboard/page.tsx` هیچ فرمت تاریخی نداشت (فقط اعداد)، نیازی به تغییر نبود.
- **تست شده:** `npx tsc --noEmit` پاک. در مرورگر (`/dashboard/orders`, `/dashboard/jobs`) تاریخ‌ها به‌صورت جلالی (مثل `۱۴۰۵/۰۴/۱۱ — ۰۳:۱۳`) بدون خطای console مرتبط با تاریخ رندر شدند.

### FE3-4 — مهاجرت جدول‌ها به DataGrid ✅
> پیش‌نیاز: FE3-1 (نیازمند `DataGrid`/`table`).
- [x] `orders/page.tsx` و `jobs/page.tsx`: جدول دستی `<table>` با `useReactTable` (client-side pagination، `pageSize=10`) به `DataGrid`/`DataGridTable`/`DataGridPagination` تبدیل شد (الگو از `apps/etebar/app/dashboard/credits/bulk-import/history/page.tsx`). ستون‌ها با `ColumnDef` تعریف شدند؛ Badge وضعیت، لینک شناسه سفارش، و `toJalaliDateTime` حفظ شدند.
- **تست شده:** `npx tsc --noEmit` پاک. در مرورگر (`/dashboard/orders`, `/dashboard/jobs`) با کاربر واقعی (`09000000000`/`123456`) هر دو صفحه با DataGrid رندر شدند — pagination footer («۱ - ۳ از ۳»، انتخاب اندازه صفحه) و همه‌ی ستون‌ها/داده‌ها صحیح نمایش داده شدند، بدون خطای console.

### FE3-5 — رفع تداخل پوشه‌ی layout ✅
- [x] بررسی شد: `app/dashboard/layout.tsx` فقط از `components/layout/demo8-layout.tsx` (مترونیک) استفاده می‌کند؛ `components/layouts/app-shell.tsx` و `sign-out-button.tsx` هیچ importer‌ای در کل کدبیس نداشتند (کد قدیمی/orphan از قبل مهاجرت به تمپلیت مترونیک؛ عملکرد signout مشابه از قبل در `components/layout/sidebar-footer.tsx` وجود دارد). طبق توصیه‌ی سند، دو فایل با `git mv` به `components/layout/` منتقل شدند و پوشه‌ی خالی `components/layouts/` حذف شد.
- **تست شده:** `npx tsc --noEmit` پاک (چون فایل‌ها بلااستفاده بودند، انتقال تأثیری بر build نداشت).

### FE3-6 — صفحه‌ی جزئیات سفارش (رفع لینک شکسته C-8 / T-03) ✅
- [x] `app/dashboard/orders/[id]/layout.tsx` + `page.tsx` (Overview) + `jobs/page.tsx` + `files/page.tsx` + `history/page.tsx` با الگوی Detail+Tabs مترونیک (`components/order-context.tsx` برای اشتراک داده بین تب‌ها، الگو از `apps/etebar/app/dashboard/personnel/[id]/`). لینک شکسته‌ی قبلی `orders/page.tsx → orders/[id]` حالا کار می‌کند (رفع C-8/T-03).
- [x] دکمه‌های Cancel / Retry / Download (TIFF) در Toolbar لایه‌ی جزئیات (نمایش شرطی بر اساس وضعیت سفارش) + تب History با timeline رویدادهای سفارش (ایجاد → شروع/پایان هر Job → وضعیت فعلی).
- **Backend لازم اضافه شد** (چون endpoint معادل وجود نداشت): `POST /api/v1/orders/:id/cancel` و `POST /api/v1/orders/:id/retry` در `wp-orders.controller.ts`/`wp-orders.service.ts` — `cancelOrder` از `ordersService.transitionTo` (state machine موجود) استفاده می‌کند؛ `retryOrder` فقط از وضعیت `FAILED` مجاز است، prompt را دوباره از `order.services`/`customPrompt`/`modelTier` می‌سازد (همان منطق `submitOrder`) و job جدید enqueue می‌کند. Endpoint موجود `GET /orders/:id` (`getOrderStatus`) و `POST /orders/:id/release` بدون تغییر مصرف شدند.
- [x] `lib/aipp-types.ts`: نوع `AippOrderDetail` جدید (فیلدهای کامل سفارش/job/file) اضافه و `AippOrderStatus` بازتعریف شد.
- **تست شده:** `npx tsc --noEmit` هر دو سمت (API + dashboard) پاک (برای API لازم بود پکیج‌های `@aipp/core`/`@aipp/prompt-engine`/`@atlas/wp`/`@aipp/ai-providers`/`@aipp/image-pipeline` که در این worktree build نشده بودند، build شوند — قبل از تغییرات من هم همین خطاها بودند، ربطی به این تسک نداشت). در مرورگر با سفارش واقعی (`PRINT_READY`, ۱ Job، ۳ فایل): هر ۴ تب رندر شدند، دکمه‌ی «دانلود فایل چاپ (TIFF)» واقعاً `POST /orders/:id/release` زد و presigned URL تازه‌ی MinIO را در تب جدید باز کرد، بدون خطای console. **محدودیت:** endpointهای جدید `cancel`/`retry` را نتوانستم از طریق کانتینر dev زنده تست کنم چون کانتینر `atlas-ai-print-api-dev` main checkout را mount می‌کند نه این worktree را (محدودیت شناخته‌شده، مستند در session قبلی)؛ صحت از طریق تطابق دقیق با الگوی endpointهای مشابه موجود (`markPaid`/`releaseHq`) و `tsc` تأیید شد.

### FE3-7 — منو و ناوبری ✅
- [x] بررسی شد: تمام بخش‌های سطح‌بالا (داشبورد/سفارشات/جاب‌ها/Providerها/Tenantها) از قبل در `sidebar-menu.tsx` هستند؛ `orders/new` و `orders/[id]` طبق قرارداد مترونیک (صفحه‌ی لیست → دکمه/لینک ردیف) از داخل `orders/page.tsx` قابل دسترسی‌اند، نه به‌عنوان آیتم منوی جدا (مشابه الگوی `personnel/[id]/edit` در etebar که در تب‌ها نیست).
- [x] **باگ واقعی پیدا و رفع شد:** `isActive()` در `sidebar-menu.tsx` از `pathname.startsWith(\`${path}/\`)` استفاده می‌کرد؛ چون `/dashboard` پیشوند همه‌ی مسیرهاست، آیتم «داشبورد» در **همه‌ی** زیرصفحه‌ها (سفارشات، جاب‌ها، ...) به‌اشتباه active نمایش داده می‌شد. رفع شد: مسیر `/dashboard` فقط با تطابق دقیق active می‌شود.
- [x] بررسی RTL: `grep` برای `pl-/pr-/ml-/mr-/left-/right-` در `components/layout/` و `app/dashboard/**` هیچ نقضی نداشت؛ در ai-print از breadcrumb استفاده نشده (بدون نقض قانون ChevronLeft).
- **تست شده:** `npx tsc --noEmit` پاک. در مرورگر با کاربر واقعی: قبل از فیکس در `/dashboard/orders` هم «داشبورد» هم «سفارشات» به‌صورت هم‌زمان `data-active=true` بودند؛ بعد از فیکس فقط «سفارشات» active است و در `/dashboard` فقط «داشبورد» active است. بدون خطای console.

### FE3-8 — typecheck/lint پاک ✅
- [x] `cd apps/ai-print && npx tsc --noEmit` پاک (شامل همه‌ی تغییرات FE3-2..FE3-7).
- [x] `pnpm lint` (`next lint`) از قبل در این پروژه شکسته است (`eslint.config.*` وجود ندارد؛ در Next.js 16.1.6 دستور `next lint` اصلاً خطای «Invalid project directory» می‌دهد، مستقل از هر تغییری) — مشکل زیرساختی preexisting که در FE3-1 هم مستند شده، خارج از scope فاز ۳ (نیازمند migrate کامل به ESLint flat-config است).
- **تست شده:** علاوه بر typecheck، بازبینی نهایی مرورگری روی همه‌ی صفحات فاز ۳ (`dashboard`, `orders`, `orders/new`, `orders/[id]` هر ۴ تب, `jobs`, `tenants`, `providers`) با کاربر واقعی انجام شد — بدون خطای console در هیچ‌کدام.

---

## ۵) فاز ۴ — امنیت: رمزنگاری کلید API (at-rest)

### S4-1 — سرویس رمزنگاری ✅
- [x] افزودن utility رمزنگاری AES-256-GCM با کلید از env (`AIPP_ENCRYPTION_KEY`) در backend. → `ProviderKeyEncryptionService` (`services/ai-print-api/src/common/provider-key-encryption.service.ts`)، کلید با SHA-256 از `AIPP_ENCRYPTION_KEY` مشتق می‌شود (۳۲ بایت)؛ فرمت ذخیره `encv1:<iv>:<authTag>:<ciphertext>` (hex). ماژول مشترک `CommonModule` در `WpModule`/`TenantsModule`/`JobsModule` وارد شد.
- [x] `wp-settings.service.ts` هنگام ذخیره encrypt و هنگام خواندن decrypt کند. → `updateProviderSettings` قبل از upsert مقدار را encrypt می‌کند؛ `getProviderSettings` از قبل اصلاً `apiKey` را select نمی‌کرد (بدون تغییر امن بود).
- [x] در `job-worker.service.ts` قبل از پاس‌دادن به provider، `apiKey` decrypt شود. → `tenantApiKeys` با `this.encryption.decrypt(c.apiKey)` ساخته می‌شود.
- [x] در UI فقط masked نمایش داده شود و مقدار خام هرگز از API برنگردد. → `TenantsService.maskConfig` در `listProviderConfigs`/`getById`/`upsertProviderConfig` مقدار را decrypt کرده و فقط masked (`sk-xxxxxxxx****************xxxx`) برمی‌گرداند؛ `apiKey` در `UpsertProviderConfigDto` اختیاری شد تا toggle کردن `isEnabled` بدون ارسال دوباره‌ی کلید (که الان masked است) کار کند؛ فرانت (`provider.actions.ts`, `provider-keys-tab.tsx`) با این تغییر هماهنگ شد.
- [x] migration داده‌ی موجود (رمزنگاری کلیدهای فعلی) — چون فقط رفتار لایه‌ی سرویس عوض شده (نه schema/نوع ستون)، به‌جای migration SQL یک اسکریپت داده‌ی idempotent اضافه شد: `services/ai-print-api/scripts/encrypt-existing-provider-keys.ts` (ردیف‌های از قبل رمزنگاری‌شده — با پیشوند `encv1:` — رد می‌شوند، دو بار اجرا امن است).
- [x] اصلاح کامنت schema که ادعای رمزنگاری دارد تا با واقعیت هماهنگ شود. → کامنت `/// AES-256-GCM ciphertext (ProviderKeyEncryptionService) — never plaintext, never returned raw by the API.` روی فیلد `apiKey` در `packages/core/database/prisma/ai-print/schema.prisma` (و کپی app-local `services/ai-print-api/prisma/schema.prisma`) اضافه شد.
- **بدون تغییر schema/migration SQL:** نوع ستون `apiKey` همان `String` ماند (فقط محتوا رمزنگاری‌شده است)، پس migration Prisma لازم نبود؛ فقط اسکریپت داده‌ی بالا برای backfill رکوردهای قدیمی.
- **تست شده:** typecheck هر دو سمت پاک (`services/ai-print-api` و `apps/ai-print`، `npx tsc --noEmit`). چون کانتینر `atlas-ai-print-api-dev` main checkout را mount می‌کند نه این worktree، تست زنده‌ی HTTP endpoint از طریق آن ممکن نبود (محدودیت شناخته‌شده، مثل FE3-6/B2-6)؛ به‌جایش با یک اسکریپت tsx مستقل (خارج از این commit) مستقیماً به DB dev واقعی (`postgresql://atlas:atlas@localhost:5432/aip_db`, تننت `default`) وصل شدم و round-trip کامل را تأیید کردم: encrypt → ذخیره در `TenantProviderConfig.apiKey` (مقدار ذخیره‌شده ≠ plaintext) → خواندن مجدد → decrypt = plaintext اصلی → `mask()` خروجی صحیح. اسکریپت migration (`encrypt-existing-provider-keys.ts`) هم با یک ردیف plaintext آزمایشی روی همان DB اجرا شد: پاس اول رمزنگاری کرد (۱ ردیف)، پاس دوم آن را رد کرد (idempotent تأیید شد؛ ردیف تست و پاس آزمایشی بعداً پاک شدند).

---

## ۶) فاز ۵ — تکمیل قابلیت‌ها و بدهی فنی

### T5-1 — دکمه‌ی «تست اتصال» پرووایدر (باقیمانده از T-02) ✅
- [x] endpoint `POST /api/v1/tenants/:id/providers/:provider/test` که با کلید تننت یک فراخوان سبک به provider بزند.
- [x] دکمه در `provider-keys-tab.tsx`.
- نتیجه: `AiProvider` (interface در `@aipp/ai-providers`) یک متد `testConnection(apiKey)` گرفت که هر پرووایدر با یک فراخوان سبک (`GET /models` برای OpenAI/GapGPT، `GET /v1beta/models` برای Gemini) پیاده می‌کند. `TenantsService.testProviderConnection` کلید تننت را با `ProviderKeyEncryptionService` decrypt و از طریق `AiFallbackService` (که به `TenantsModule` اضافه شد) صدا می‌زند. تست دستی با یک کلید نامعتبر روی هر سه پرووایدر (از طریق DB dev واقعی، چون کانتینر dev این worktree را mount نمی‌کند) پاسخ ساختارمند `{ok:false, message}` از سرویس واقعی گرفت — منطق سرتاسری (decrypt → فراخوان provider واقعی → پاسخ) تأیید شد.

### T5-2 — Mock تصویر در worker ✅
- [x] `createAiMockImage` قبلاً یک SVG را مستقیم برمی‌گرداند و به `runImagePipeline` می‌داد. → افزوده شد: `rasterizeSvg()` (`packages/ai-print/image-pipeline/src/svg-rasterizer.ts`, با `sharp(svg).png().toBuffer()`) که در `createAiMockImage` (`job-worker.service.ts`) قبل از return صدا زده می‌شود؛ خروجی الان یک PNG واقعی است، نه بایت‌های متنی SVG.
- **بررسی root-cause واقعی (تست شده با اجرای مستقیم `runImagePipeline` روی کد build-شده، هم لوکال هم داخل کانتینر `atlas-ai-print-api-dev`):**
  - برخلاف فرض اولیه، `sharp` خودش SVG را بدون خطا می‌خواند (`rsvg` در build sharp/vips فعلی وجود دارد) — pipeline با SVG خام هم شکست نمی‌خورد.
  - باگ واقعی جای دیگری است: `convertToCmyk()` (`image-pipeline/src/cmyk-converter.ts`) با `sharp().toColourspace('cmyk').tiff()` خروجی TIFF تولید می‌کند که برچسب `photometric` آن همچنان `RGB` می‌ماند (تأیید شده با `identify -verbose`) — این برای **همه‌ی تصاویر** (نه فقط mock) اتفاق می‌افتد و همیشه به fallback با باینری خارجی `convert` (ImageMagick) می‌افتد. این باینری در کانتینر dev (`atlas-ai-print-api-dev`) نصب است (تأیید با `docker exec ... which convert`) اما در `docker/prod/Dockerfile.api` هیچ `apt-get install imagemagick` صریحی نیست — وابستگی ضمنی و مستندنشده به image پایه‌ی خصوصی رجیستری. **این یک ریسک زیرساختی بزرگ‌تر و جدا از scope همین تسک است** (نیاز به تغییر Dockerfile production دارد که طبق گاردریل این سند نباید بدون تصمیم صریح کاربر انجام شود) — به کاربر گزارش شد؛ فعلاً فقط مستند می‌شود، فیکس نشد.
  - همچنین `allowMock()` در هر سه پرووایدر (`openai.provider.ts`, `gemini.provider.ts`, `gapgpt.provider.ts`) پیش‌فرضش «فعال مگر `AI_PROVIDER_MOCK=false`» است — یعنی در production هم اگر تننتی کلید API نداشته باشد، به‌جای خطای واضح، بی‌صدا به mock سقوط می‌کند. کاربر این مورد را هم به‌صراحت خارج از scope T5-2 نگه داشت (گزینه‌ی مربوطه در تصمیم‌گیری انتخاب نشد)؛ فیکس نشد، فقط مستند شد.
- **تست شده:** `rasterizeSvg` + `runImagePipeline` با محتوای واقعی mock SVG اجرا شد → خروجی PNG معتبر (magic bytes `89 50 4e 47`)، pipeline کامل (preview/print-ready TIFF) بدون خطا تولید کرد؛ `detectImageFormat` حالا PNG را درست تشخیص می‌دهد (قبلاً چون بایت‌های SVG با هیچ magic-byte مطابقت نداشت، به‌اشتباه به `image/jpeg` پیش‌فرض می‌خورد). `npx tsc --noEmit` در `services/ai-print-api` پاک. schema/migration تغییر نکرد.

### T5-3 — یکسان‌سازی سرویس‌ها به‌عنوان source of truth ✅
- [x] منبع واحد جدید (سمت TS): `SERVICE_CATALOG` و `ALL_SERVICE_TYPES` در `packages/ai-print/core/src/constants/services.ts` (لیست ۶ سرویس + برچسب فارسی + قیمت پیش‌فرض، keyed روی `ServiceType`). از `@aipp/core` export شد.
  - `pricing.service.ts`: آبجکت `defaults` هاردکدشده حذف و با `DEFAULT_SERVICE_PRICES` (مشتق از `SERVICE_CATALOG`) جایگزین شد.
  - `wp-orders.service.ts::toServiceType`: map دستی ۶‌تایی حذف و با چک روی `ALL_SERVICE_TYPES` جایگزین شد (اضافه‌شدن سرویس جدید به core خودکار اینجا هم منعکس می‌شود).
  - `apps/ai-print/app/dashboard/orders/new/page.tsx`: آرایه‌ی محلی `SERVICE_OPTIONS` حذف شد؛ حالا از `ALL_SERVICE_TYPES`/`SERVICE_CATALOG` می‌خواند و دکمه‌ها برچسب فارسی نشان می‌دهند (قبلاً کلید خام انگلیسی نشان می‌داد). `@aipp/core` به `apps/ai-print/package.json` اضافه شد (قبلاً وابستگی نداشت؛ فقط enum/const است، مشکلی برای bundle فرانت ندارد).
- **محدودیت شناخته‌شده (مستند شد، فیکس نشد):** PHP (`plugins/ai-print-wp`) نمی‌تواند مستقیم از ماژول TS ایمپورت کند. راه‌حل عملی: `ProductFields::SERVICES` (حالا `public const`) به‌عنوان تک منبع سمت PHP نگه داشته شد و `OrderForm.php` (که قبلاً همان ۶ سرویس را جداگانه هاردکد کرده بود) حالا از همان `ProductFields::SERVICES` می‌خواند — یک لایه‌ی تکرار حذف شد، اما همگام‌سازی بین `SERVICE_CATALOG` (TS) و `ProductFields::SERVICES` (PHP) هنوز دستی است؛ کامنت بالای `ProductFields.php` این را صریح یادآوری می‌کند.
- **تست شده:** `npx tsc --noEmit` پاک در `services/ai-print-api` و `apps/ai-print`؛ `php -l` روی هر دو فایل PHP تغییریافته پاک. schema/migration تغییر نکرد.

### T5-4 — پاکسازی خروجی دیباگ در plugin ✅
- [x] حذف `<pre>JSON</pre>` و `Raw Response` از `OrderForm.php` و `PreviewGallery.php` در مسیر کاربر نهایی.
- نتیجه: `OrderForm.php` دو خروجی خام JSON (نتیجه آپلود ناموفق و نتیجه ثبت سفارش) را با پیام‌های فارسی ساده جایگزین کرد (`آپلود تصویر به API ناموفق بود.` / `سفارش با موفقیت ثبت شد.` یا `ثبت سفارش ناموفق بود...`). `PreviewGallery.php` از قبل فاقد هرگونه dump خام بود — دیگر جایی برای پاکسازی نداشت. تنها `<pre>` باقی‌مانده در پلاگین در `Admin/SettingsPage.php` است که برای نتیجه‌ی تست اتصال در پنل ادمین (نه مسیر کاربر نهایی) استفاده می‌شود و خارج از scope این تسک است. `php -l` روی هر دو فایل پاک.

### T5-5 — موارد کوچک باقیمانده از TASKS.md
- [x] T-04: بررسی `app/api/aipp/[...path]/route.ts` و خواندن درست `AIPP_API_BASE_URL` در runtime.
  - نتیجه: `AIPP_API_BASE_URL` قبلاً هم واقعاً در runtime خوانده می‌شد نه build-time — چون Route Handlerها (برخلاف `NEXT_PUBLIC_*` که با `ENV NEXT_PUBLIC_API_BASE_URL=${...}` در `docker/prod/Dockerfile` قبل از `next build` باندل می‌شوند) در Next.js pre-render نمی‌شوند و کدشان فقط هنگام اجرای فرآیند Node سرور خوانده می‌شود؛ `docker-compose.{dev,prod}.yml` هم `AIPP_API_BASE_URL` را به‌عنوان `environment:` (نه build arg) به کانتینر می‌دهند. با این حال مقدار در دو `const` سطح-ماژول محاسبه می‌شد که فقط یک‌بار در اولین import ماژول ارزیابی می‌شدند؛ برای رفع هرگونه ابهام، `API_BASE`/`API_TOKEN` به توابع `getApiBase()`/`getApiToken()` تبدیل شدند که `process.env` را در هر request مستقیماً می‌خوانند. رفتار قبلی و بعدی برای container‌هایی که یک‌بار start می‌شوند یکسان است؛ فقط صراحت کد را بالا برد. `npx tsc --noEmit` در `apps/ai-print` پاک (بعد از `pnpm --filter @aipp/core build`). بدون تغییر UI قابل مشاهده در مرورگر (route سرور-به-سرور است).
- [x] T-05: افزودن `db:seed:ai-print` و اتصال به `deploy.sh`.
  - نتیجه: `prisma/ai-print/seed.ts` از قبل وجود داشت (idempotent، فقط یک `User` با `upsert` می‌سازد). اسکریپت `"db:seed:ai-print": "tsx prisma/ai-print/seed.ts"` به `packages/core/database/package.json` اضافه شد. یک بلاک seed برای ai-print (esbuild bundle → `docker cp` → `docker exec atlas-ai-print-api-prod node /app/seed.js`) طبق همان الگوی etebar/payroll به `reset_and_seed()` در `scripts/deploy.sh` اضافه شد؛ برخلاف etebar/payroll هیچ `TRUNCATE` برای ai-print اضافه نشد چون seed خودش idempotent است (upsert) و نیازی به پاک‌سازی قبل از seed ندارد. **تست شده:** با `AI_PRINT_DATABASE_URL=postgresql://atlas:atlas@localhost:5432/aip_db npx tsx prisma/ai-print/seed.ts` و هم از طریق `pnpm --filter @atlas/database db:seed:ai-print` روی DB dev واقعی اجرا شد؛ رکورد `User` (phone=09154290363, role=SUPER_ADMIN) ساخته شد. اجرای دوم بدون خطا و بدون رکورد تکراری (تأیید با query مستقیم روی جدول `User`) — idempotent تأیید شد. `bash -n scripts/deploy.sh` پاک. schema/migration تغییر نکرد.
- [x] T-06: نمودارهای داشبورد (recharts) — اختیاری برای MVP.
  - تصمیم کاربر: نمودار سفارشات = ۳۰ روز اخیر/روزانه؛ نمودار providerها = تعداد Job به تفکیک provider.
  - نتیجه: `recharts@2.15.1` به `apps/ai-print/package.json` اضافه شد (نسخه‌ی هماهنگ با `apps/aatilis-panel`). کامپوننت‌های wrapper شادسیان‌سبک `ChartContainer`/`ChartTooltip`/`ChartTooltipContent` از `apps/aatilis-panel/components/ui/chart.tsx` بدون تغییر به `apps/ai-print/components/ui/chart.tsx` کپی شد (کامنت `// Source:`).
  - **Backend:** endpoint جدید `GET /api/v1/dashboard/orders-timeseries?days=30` (`dashboard.controller.ts` + `dashboard.service.ts::getOrdersTimeseries`) که تعداد `Order` تننت را در `days` روز اخیر بر اساس `createdAt` (به تفکیک روز، UTC `YYYY-MM-DD`) گروه‌بندی می‌کند و برای روزهای بدون سفارش هم `count: 0` برمی‌گرداند (نمودار پیوسته بدون gap).
  - **Frontend:** دو کارت نمودار به `apps/ai-print/app/dashboard/page.tsx` اضافه شد: «سفارش‌ها در ۳۰ روز اخیر» (`LineChart`، برچسب محور X با `toJalali` از `@atlas/persian-date`) و «استفاده از Providerها (تعداد Job)» (`BarChart`، از همان داده‌ی موجود `dashboard/providers/health` — نیازی به endpoint جدید نداشت چون فیلد `total` از قبل تعداد Job هر provider را دارد).
  - **تست شده:** `npx tsc --noEmit` در `services/ai-print-api` و `apps/ai-print` پاک (بعد از build کردن `@aipp/core`/`@aipp/ai-providers`/`@aipp/image-pipeline`/`@aipp/prompt-engine`/`@atlas/wp`). منطق `getOrdersTimeseries` با اسکریپت مستقل روی DB dev واقعی (`aip_db`) تأیید شد (۳۰ باکت روزانه، سفارش‌های `2026-07-01` درست شمرده شدند). چون کانتینر `atlas-ai-print-api-dev` این worktree را mount نمی‌کند (محدودیت شناخته‌شده، مثل T5-1/S4-1)، endpoint جدید در آن کانتینر در دسترس نبود؛ به‌جایش دیتابیس dev را مستقیم seed کردیم (T-05) و با کاربر seed‌شده (`09154290363`) وارد داشبورد زنده (`next dev` مستقیم از این worktree، پورت خودکار) شدیم — کارت «استفاده از Providerها» با داده‌ی واقعی رندر شد (نمودار میله‌ای با برچسب‌های `gapgpt`/`standard`، بدون خطای کنسول)؛ کارت «سفارش‌ها» چون endpoint در API کانتینر موجود نیست حالت خالی («داده‌ای ثبت نشده است.») نشان داد — رفتار مورد انتظار و graceful، نه کرش. `pnpm lint` در `apps/ai-print` از قبل (حتی روی `main` بدون این تغییرات) با خطای `next lint` (`Invalid project directory`) شکست می‌خورد — مشکل از قبل موجود و خارج از scope این تسک.

- [x] T-07: فیلتر پیشرفته‌ی سفارشات (`Search input` + فیلتر status) در `orders/page.tsx` — قبلاً به‌اشتباه در بازبینی نهایی جا افتاده بود و در سند `TASKS.md` بدون تیک مانده بود.
  - نتیجه: `orders/page.tsx` فقط pagination داشت (از FE3-4)؛ search/status filter واقعاً پیاده نشده بودند (برخلاف تصور اولیه که «DataGrid خودش این امکانات را داره» — `DataGrid` فقط زیرساخت `getFilteredRowModel` را می‌دهد، UI باید دستی wire بشه). دو state جدید (`searchQuery`, `statusFilter`) + `filteredData` (client-side، طبق الگوی `apps/etebar/app/dashboard/_components/teams.tsx`) اضافه شد: search روی `id` و برچسب فارسی status، و یک `Select` با همه‌ی ۸ وضعیت `OrderStatus` (+ «همه‌ی وضعیت‌ها»). ضمناً یک باگ preexisting رفع شد: `getStatusLabel`/`getStatusVariant` محلی در این فایل روی مقادیر lowercase (`pending`, `completed`, ...) چک می‌کردند در حالی که enum واقعی از Prisma uppercase است (`PENDING`, `PRINT_READY`, ...) — یعنی Badge همیشه به `default`/raw fallback می‌افتاد. این دو تابع حذف و با `getOrderStatusLabel`/`getOrderStatusVariant`/`ORDER_STATUS_LABELS` از `orders/[id]/constants/status.tsx` (منبع واحد موجود از FE3-6) جایگزین شدند.
  - **تست شده:** `npx tsc --noEmit` در `apps/ai-print` پاک. در مرورگر با کاربر seed‌شده: هر ۳ سفارش موجود درست با برچسب «آماده چاپ» نمایش داده شدند (قبل از فیکس باگ، به‌خاطر case mismatch به fallback می‌افتاد)؛ جستجوی شناسه یک سفارش خاص نتیجه را به همان یک ردیف محدود کرد («۱ - ۱ از ۱»)؛ انتخاب فیلتر «ناموفق» چون هیچ سفارشی این وضعیت را ندارد نتیجه‌ی خالی («داده‌ای یافت نشد» / «۱ - ۰ از ۰») نشان داد؛ برگشت به «آماده چاپ» هر ۳ ردیف را برگرداند — بدون خطای console.

---

## ۷) جمع‌بندی اولویت‌ها

| فاز | عنوان | اولویت | وابستگی |
|-----|-------|--------|---------|
| ۱ | اتصال native ووکامرس (F1-1..F1-7) | 🔴 حیاتی | B2-1 (وضعیت PAID) |
| ۲ | یکدست‌سازی backend + API-only (B2-1..B2-6) | 🔴 بالا | — |
| ۳ | یکدست‌سازی frontend طبق تمپلیت (FE3-1..FE3-8) | 🟠 بالا | FE3-1 اول |
| ۴ | رمزنگاری کلید API (S4-1) | 🟠 بالا | B2-2 |
| ۵ | تکمیل قابلیت‌ها و بدهی فنی (T5-*) | 🟡 متوسط | — |

### مسیر پیشنهادی اجرا
1. **B2-1** (وضعیت PAID) → پیش‌نیاز فلوی پرداخت.
2. **فاز ۱** کامل (اتصال native ووکامرس) → قلب MVP.
3. **B2-4 / B2-3** (رفع GapGPT tenantModels و منبع واحد پرووایدر) → تا modelTier واقعاً کار کند.
4. **S4-1** (رمزنگاری) قبل از ورود کلیدهای واقعی مشتری.
5. **B2-2** (API-only) و سپس **فاز ۳** (یکدست‌سازی UI).
6. **فاز ۵** به‌عنوان پالایش نهایی.

---

## ۸) نکات یکپارچگی که باید در PRها رعایت شوند
- هر تغییر schema → migration idempotent طبق [`DATABASE_MIGRATIONS.md`](../../etebar/DATABASE_MIGRATIONS.md) (`IF [NOT] EXISTS`، DO block برای FK/Enum) و sync نسخه‌ی app-local اگر لازم بود.
- هر صفحه‌ی جدید frontend → کپی از `vendor/metronic/`، کامنت `// Source:`، import فقط از `@/components/ui/`، تاریخ جلالی، RTL با `start/end`، سپس `npx tsc --noEmit` پاک.
- منبع واحد برای: قیمت (`pricing.service.ts`)، لیست سرویس‌ها و پرووایدرها (`@aipp/core`)، و شکل پاسخ API (`{ success, data }`).
