-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "ArvanCdnStatus" AS ENUM ('NOT_CONNECTED', 'CDN_REGISTERED', 'CDN_ACTIVE', 'ORIGIN_CONFIGURED', 'LIVE', 'FAILED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- AlterTable: ArvanCloud CDN connection fields on "domains"
ALTER TABLE "domains" ADD COLUMN IF NOT EXISTS "siteId" TEXT;
ALTER TABLE "domains" ADD COLUMN IF NOT EXISTS "cdnStatus" "ArvanCdnStatus" NOT NULL DEFAULT 'NOT_CONNECTED';
ALTER TABLE "domains" ADD COLUMN IF NOT EXISTS "arvanDomainId" TEXT;
ALTER TABLE "domains" ADD COLUMN IF NOT EXISTS "nsRecords" JSONB;
ALTER TABLE "domains" ADD COLUMN IF NOT EXISTS "currentNs" JSONB;
ALTER TABLE "domains" ADD COLUMN IF NOT EXISTS "dnsCloud" BOOLEAN;
ALTER TABLE "domains" ADD COLUMN IF NOT EXISTS "cdnCheckedAt" TIMESTAMP(3);
ALTER TABLE "domains" ADD COLUMN IF NOT EXISTS "cdnFailureReason" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "domains_siteId_idx" ON "domains"("siteId");
CREATE INDEX IF NOT EXISTS "domains_cdnStatus_idx" ON "domains"("cdnStatus");
CREATE UNIQUE INDEX IF NOT EXISTS "domains_arvanDomainId_key" ON "domains"("arvanDomainId");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'domains_siteId_fkey') THEN
        ALTER TABLE "domains" ADD CONSTRAINT "domains_siteId_fkey"
        FOREIGN KEY ("siteId") REFERENCES "sites"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
