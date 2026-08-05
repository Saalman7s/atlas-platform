-- AlterTable: Event — شناسه‌ی خوانا برای لینک عمومی نظرسنجی (نام دوره، فاصله→خط‌تیره)
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "slug" TEXT;

-- Backfill: ساخت slug یکتا در سطح tenant برای دوره‌های موجود
DO $$
DECLARE
  r RECORD;
  base TEXT;
  candidate TEXT;
  suffix INT;
BEGIN
  FOR r IN SELECT id, "tenantId", name FROM "Event" WHERE slug IS NULL ORDER BY "createdAt" ASC LOOP
    base := regexp_replace(trim(r.name), '\s+', '-', 'g');
    IF base = '' THEN
      base := 'dore';
    END IF;
    candidate := base;
    suffix := 2;
    WHILE EXISTS (SELECT 1 FROM "Event" WHERE "tenantId" = r."tenantId" AND slug = candidate) LOOP
      candidate := base || '-' || suffix;
      suffix := suffix + 1;
    END LOOP;
    UPDATE "Event" SET slug = candidate WHERE id = r.id;
  END LOOP;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "Event_tenantId_slug_key" ON "Event"("tenantId", "slug");
