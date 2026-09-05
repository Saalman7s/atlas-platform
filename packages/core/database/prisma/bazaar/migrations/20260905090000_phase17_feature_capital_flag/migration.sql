-- فاز ۱۷ افزودهٔ ۱۴۰۵/۰۶/۱۵: بستن تلهٔ ۶-۲ — «هیچ شریک فعال» تا امروز همیشه بی‌صدا
-- یعنی «این فروشگاه ماژول سرمایه ندارد». برای سازمانی که واقعاً شریک تعریف کرده
-- (آوین) این خطرناک است: اگر شرکا حذف/غیرفعال شوند، فاکتورها بی‌صدا بدون آوردهٔ
-- اعتباری تأیید می‌شدند. این فلگ صریح می‌کند کدام سازمان اصلاً از این ماژول استفاده
-- می‌کند، تا نبود شریک فعال برایش خطا باشد نه سکوت.
--
-- الگوی idempotent طبق docs/core/DATABASE_MIGRATIONS.md.

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "featureCapital" BOOLEAN NOT NULL DEFAULT false;

-- تنها سازمانی که امروز واقعاً شریک/سرمایه‌گذار تعریف می‌کند
UPDATE "Organization" SET "featureCapital" = true WHERE "slug" = 'aaween';
