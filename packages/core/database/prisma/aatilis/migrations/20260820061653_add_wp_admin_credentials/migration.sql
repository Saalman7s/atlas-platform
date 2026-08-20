-- AlterTable: WordPress admin username (persisted, viewable anytime) + one-time
-- reveal password (cleared to NULL after first GET /api/sites/[id]/credentials)
ALTER TABLE "sites" ADD COLUMN IF NOT EXISTS "wpAdminUser" TEXT;
ALTER TABLE "sites" ADD COLUMN IF NOT EXISTS "wpAdminPasswordOnce" TEXT;
