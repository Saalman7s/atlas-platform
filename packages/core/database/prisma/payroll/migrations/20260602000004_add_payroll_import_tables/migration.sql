-- DropIndex
DROP INDEX IF EXISTS "PayrollPersonnel_mobile_idx";

-- AlterTable: align nullable personnel fields with schema
ALTER TABLE "PayrollPersonnel"
ALTER COLUMN "mobile" DROP NOT NULL,
ALTER COLUMN "joinDate" DROP NOT NULL;

-- AlterTable: align payroll item totals with schema-managed values
ALTER TABLE "PayrollItem"
ALTER COLUMN "totalIncome" DROP DEFAULT,
ALTER COLUMN "totalDeductions" DROP DEFAULT,
ALTER COLUMN "netPay" DROP DEFAULT;

-- CreateTable: PersonnelImport
CREATE TABLE IF NOT EXISTS "PersonnelImport" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "sheetName" TEXT,
    "headerRow" INTEGER NOT NULL DEFAULT 1,
    "availableSheets" JSONB,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "uploadedById" TEXT NOT NULL,
    "errorMessage" TEXT,
    "columnMapping" JSONB,
    "summary" JSONB,
    "report" JSONB,
    "importMode" TEXT NOT NULL DEFAULT 'CREATE',
    "overwriteExisting" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PersonnelImport_pkey" PRIMARY KEY ("id")
);

-- CreateTable: PayrollImport
CREATE TABLE IF NOT EXISTS "PayrollImport" (
    "id" TEXT NOT NULL,
    "monthlyPayrollId" TEXT,
    "contractId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "uploadedById" TEXT,
    "errorMessage" TEXT,
    "columnMapping" JSONB,
    "summary" JSONB,
    "report" JSONB,
    "autoCreatePersonnel" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayrollImport_pkey" PRIMARY KEY ("id")
);

-- CreateTable: MonthlyPayrollColumnVisibility
CREATE TABLE IF NOT EXISTS "MonthlyPayrollColumnVisibility" (
    "id" TEXT NOT NULL,
    "monthlyPayrollId" TEXT NOT NULL,
    "columnConfigId" TEXT NOT NULL,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyPayrollColumnVisibility_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PersonnelImport_contractId_idx" ON "PersonnelImport"("contractId");
CREATE INDEX IF NOT EXISTS "PersonnelImport_uploadedById_idx" ON "PersonnelImport"("uploadedById");
CREATE INDEX IF NOT EXISTS "PersonnelImport_status_idx" ON "PersonnelImport"("status");
CREATE INDEX IF NOT EXISTS "PersonnelImport_uploadedAt_idx" ON "PersonnelImport"("uploadedAt");

CREATE INDEX IF NOT EXISTS "PayrollImport_contractId_idx" ON "PayrollImport"("contractId");
CREATE INDEX IF NOT EXISTS "PayrollImport_monthlyPayrollId_idx" ON "PayrollImport"("monthlyPayrollId");
CREATE INDEX IF NOT EXISTS "PayrollImport_uploadedById_idx" ON "PayrollImport"("uploadedById");
CREATE INDEX IF NOT EXISTS "PayrollImport_status_idx" ON "PayrollImport"("status");
CREATE INDEX IF NOT EXISTS "PayrollImport_uploadedAt_idx" ON "PayrollImport"("uploadedAt");

CREATE INDEX IF NOT EXISTS "MonthlyPayrollColumnVisibility_monthlyPayrollId_idx"
ON "MonthlyPayrollColumnVisibility"("monthlyPayrollId");

CREATE INDEX IF NOT EXISTS "MonthlyPayrollColumnVisibility_columnConfigId_idx"
ON "MonthlyPayrollColumnVisibility"("columnConfigId");

CREATE UNIQUE INDEX IF NOT EXISTS "MonthlyPayrollColumnVisibility_monthlyPayrollId_columnConfi_key"
ON "MonthlyPayrollColumnVisibility"("monthlyPayrollId", "columnConfigId");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PersonnelImport_contractId_fkey') THEN
        ALTER TABLE "PersonnelImport" ADD CONSTRAINT "PersonnelImport_contractId_fkey"
        FOREIGN KEY ("contractId") REFERENCES "PayrollContract"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PersonnelImport_uploadedById_fkey') THEN
        ALTER TABLE "PersonnelImport" ADD CONSTRAINT "PersonnelImport_uploadedById_fkey"
        FOREIGN KEY ("uploadedById") REFERENCES "User"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PayrollImport_contractId_fkey') THEN
        ALTER TABLE "PayrollImport" ADD CONSTRAINT "PayrollImport_contractId_fkey"
        FOREIGN KEY ("contractId") REFERENCES "PayrollContract"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PayrollImport_monthlyPayrollId_fkey') THEN
        ALTER TABLE "PayrollImport" ADD CONSTRAINT "PayrollImport_monthlyPayrollId_fkey"
        FOREIGN KEY ("monthlyPayrollId") REFERENCES "MonthlyPayroll"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PayrollImport_uploadedById_fkey') THEN
        ALTER TABLE "PayrollImport" ADD CONSTRAINT "PayrollImport_uploadedById_fkey"
        FOREIGN KEY ("uploadedById") REFERENCES "User"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'MonthlyPayrollColumnVisibility_monthlyPayrollId_fkey') THEN
        ALTER TABLE "MonthlyPayrollColumnVisibility" ADD CONSTRAINT "MonthlyPayrollColumnVisibility_monthlyPayrollId_fkey"
        FOREIGN KEY ("monthlyPayrollId") REFERENCES "MonthlyPayroll"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'MonthlyPayrollColumnVisibility_columnConfigId_fkey') THEN
        ALTER TABLE "MonthlyPayrollColumnVisibility" ADD CONSTRAINT "MonthlyPayrollColumnVisibility_columnConfigId_fkey"
        FOREIGN KEY ("columnConfigId") REFERENCES "PayrollColumnConfig"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
