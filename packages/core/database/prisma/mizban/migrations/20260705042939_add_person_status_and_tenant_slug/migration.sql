-- CreateEnum: PersonStatus
DO $$ BEGIN
 CREATE TYPE "PersonStatus" AS ENUM ('REGISTERED', 'ADMITTED', 'EXITED', 'NO_SHOW');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- AlterTable: Person - status + exitedAt
ALTER TABLE "Person" ADD COLUMN IF NOT EXISTS "status" "PersonStatus" NOT NULL DEFAULT 'ADMITTED';
ALTER TABLE "Person" ADD COLUMN IF NOT EXISTS "exitedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Person_tenantId_eventId_status_idx" ON "Person"("tenantId", "eventId", "status");

-- AlterTable: Tenant - slug (nullable first, backfill, then NOT NULL + unique)
ALTER TABLE "Tenant" ADD COLUMN IF NOT EXISTS "slug" TEXT;

UPDATE "Tenant" SET "slug" = lower(regexp_replace("id", '[^a-zA-Z0-9]+', '', 'g')) WHERE "slug" IS NULL;

ALTER TABLE "Tenant" ALTER COLUMN "slug" SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "Tenant_slug_key" ON "Tenant"("slug");
