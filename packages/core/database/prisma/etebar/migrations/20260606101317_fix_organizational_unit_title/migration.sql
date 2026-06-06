-- AlterTable: OrganizationalUnit - Rename 'name' to 'title' (if exists)
-- This migration is idempotent - safe to run on databases where 'name' doesn't exist
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'OrganizationalUnit' AND column_name = 'name'
  ) THEN
    ALTER TABLE "OrganizationalUnit" RENAME COLUMN "name" TO "title";
  END IF;
END $$;

-- Note: This migration handles production databases where 'name' exists
-- and development databases where the column is already named 'title'
