-- Step 1: Add ACTIVE to InstallmentStatus enum first
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum e
        JOIN pg_type t ON e.enumtypid = t.oid
        WHERE t.typname = 'InstallmentStatus' AND e.enumlabel = 'ACTIVE'
    ) THEN
        ALTER TYPE "InstallmentStatus" ADD VALUE 'ACTIVE';
    END IF;
END $$;
