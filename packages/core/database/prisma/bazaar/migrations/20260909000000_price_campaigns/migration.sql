-- فیچر «کمپین قیمت جشنواره» (docs/bazaar/features/price-campaigns.md).
--
-- جدول جدید PriceCampaign — کمپین تاریخ‌دار با قاعدهٔ درصد+گردکردن+تعدیل جذاب، مستقل از
-- Product.discountPercent / Category.discountPercent موجود. اسنپ‌شات اعمال‌شده روی هر
-- فاکتور در InvoiceItem.discountLabel نگه داشته می‌شود (ستون جدید زیر).

-- CreateTable
CREATE TABLE IF NOT EXISTS "PriceCampaign" (
    "id"             TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "title"          TEXT NOT NULL,
    "percent"        INTEGER NOT NULL,
    "roundStep"      INTEGER NOT NULL DEFAULT 0,
    "charmDelta"     INTEGER NOT NULL DEFAULT 0,
    "startsAt"       TIMESTAMP(3) NOT NULL,
    "endsAt"         TIMESTAMP(3),
    "isActive"       BOOLEAN NOT NULL DEFAULT true,
    "categoryIds"    TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"      TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PriceCampaign_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PriceCampaign_organizationId_idx" ON "PriceCampaign"("organizationId");
CREATE INDEX IF NOT EXISTS "PriceCampaign_organizationId_isActive_startsAt_endsAt_idx"
    ON "PriceCampaign"("organizationId", "isActive", "startsAt", "endsAt");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PriceCampaign_organizationId_fkey') THEN
        ALTER TABLE "PriceCampaign" ADD CONSTRAINT "PriceCampaign_organizationId_fkey"
        FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AlterTable: اسنپ‌شات برچسب منبع تخفیف — nullable، بدون backfill (اقلام قدیمی NULL می‌مانند)
ALTER TABLE "InvoiceItem" ADD COLUMN IF NOT EXISTS "discountLabel" TEXT;
