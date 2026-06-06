-- AlterTable: Add 'type' column to OrganizationalUnit (if not exists)
-- This migration is idempotent - safe to run multiple times
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'OrganizationalUnit' AND column_name = 'type'
  ) THEN
    ALTER TABLE "OrganizationalUnit" ADD COLUMN "type" TEXT;
  END IF;
END $$;
