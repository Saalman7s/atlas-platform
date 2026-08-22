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
| **۳** | API/UI خواندنی | ✅ تکمیل | (این کامیت) | ۱۴۰۵/۰۶/۰۱ |
| **۴** | جریان تأیید تصویر | ⏳ | — | — |
| **۵** | موتور همگام‌سازی ووکامرس | ⏳ | — | — |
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

## نکته‌های جاری (هدف متحرک)

- دسته‌بندی هنوز در کالاپیکس Python در حال توسعه است. اگر `category_tree` جدید اضافه شد، `scripts/migrate-from-sqlite.ts` باید به‌روز شود — این تنها نقطه‌ی اتصال شکننده است.
- `category_tree` در بکاپ فعلی (مرجع مهاجرت) هنوز وجود ندارد — اسکریپت گرایسفول handle می‌کند.
