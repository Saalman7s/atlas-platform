-- AlterTable: store unmatched payroll period import metadata
ALTER TABLE "MonthlyPayroll"
ADD COLUMN IF NOT EXISTS "metadata" JSONB;

-- AlterTable: store unmatched payroll item import metadata
ALTER TABLE "PayrollItem"
ADD COLUMN IF NOT EXISTS "metadata" JSONB;
