-- فیچر «واحد واقعی اندازه‌گیری» (docs/bazaar/features/real-units.md).
--
-- ستون جدید، nullable، بدون backfill. هر ۲۱۰ محصول موجود روی این ستون `NULL` می‌مانند —
-- یعنی apps/bazaar/lib/units/catalog.ts آن‌ها را COUNT با ضریب ۱ می‌بیند، دقیقاً همان
-- رفتار امروز، بدون هیچ تبدیل مقداری. انتخاب واحد واقعی («کیلوگرم» برای شیره، «لیتر»
-- برای روغن) بعداً و محصول‌به‌محصول توسط سعید انجام می‌شود — کار انسان است، نه migration.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "unitCode" TEXT;
