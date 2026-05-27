-- Fix PersonnelStatus enum to only have ACTIVE and INACTIVE

-- First, update any SUSPENDED or RETIRED records to INACTIVE (if they exist)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PersonnelStatus' AND typcategory = 'E') THEN
    UPDATE "Personnel" SET status = 'INACTIVE' WHERE status IN ('SUSPENDED', 'RETIRED');
  END IF;
END $$;

-- AlterEnum: Remove SUSPENDED and RETIRED from PersonnelStatus
-- Only if old enum still exists
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PersonnelStatus' AND typcategory = 'E') THEN
    -- Check if new enum doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PersonnelStatus_new') THEN
      -- Step 1: Create new enum
      CREATE TYPE "PersonnelStatus_new" AS ENUM ('ACTIVE', 'INACTIVE');

      -- Step 2: Drop the old enum default before changing the column type.
      -- PostgreSQL cannot cast a default value that is bound to the old enum.
      ALTER TABLE "Personnel" ALTER COLUMN "status" DROP DEFAULT;

      -- Step 3: Alter column to use new enum
      ALTER TABLE "Personnel" ALTER COLUMN "status" TYPE "PersonnelStatus_new" USING ("status"::text::"PersonnelStatus_new");

      -- Step 4: Drop old enum
      DROP TYPE "PersonnelStatus";

      -- Step 5: Rename new enum to original name
      ALTER TYPE "PersonnelStatus_new" RENAME TO "PersonnelStatus";

      -- Step 6: Restore the schema default on the renamed enum type
      ALTER TABLE "Personnel" ALTER COLUMN "status" SET DEFAULT 'ACTIVE'::"PersonnelStatus";
    END IF;
  END IF;
END $$;
