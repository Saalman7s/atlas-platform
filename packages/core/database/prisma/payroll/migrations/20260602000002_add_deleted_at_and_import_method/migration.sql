-- AlterTable: add soft-delete marker for payroll personnel
ALTER TABLE "PayrollPersonnel"
ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

-- AlterTable: track how a monthly payroll period was imported
ALTER TABLE "MonthlyPayroll"
ADD COLUMN IF NOT EXISTS "importMethod" TEXT NOT NULL DEFAULT 'excel';

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PayrollPersonnel_deletedAt_idx"
ON "PayrollPersonnel"("deletedAt");
