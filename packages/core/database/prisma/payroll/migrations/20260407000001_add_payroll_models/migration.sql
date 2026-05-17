-- AlterTable: Change OTP mobile to nationalCode (idempotent)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'OTP') THEN
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'OTP' AND column_name = 'mobile') THEN
            ALTER TABLE "OTP" RENAME COLUMN "mobile" TO "nationalCode";
        END IF;
    END IF;
END $$;

DROP INDEX IF EXISTS "OTP_mobile_idx";
CREATE INDEX IF NOT EXISTS "OTP_nationalCode_idx" ON "OTP"("nationalCode");

-- CreateTable: MonthlyPayroll (idempotent)
CREATE TABLE IF NOT EXISTS "MonthlyPayroll" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "workDays" INTEGER NOT NULL DEFAULT 31,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "finalizedAt" TIMESTAMP(3),
    "finalizedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MonthlyPayroll_pkey" PRIMARY KEY ("id")
);

-- CreateTable: PayrollItem (idempotent)
CREATE TABLE IF NOT EXISTS "PayrollItem" (
    "id" TEXT NOT NULL,
    "monthlyPayrollId" TEXT NOT NULL,
    "personnelId" TEXT NOT NULL,
    "workDays" INTEGER NOT NULL,
    "workDaysPercent" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "vacationDays" INTEGER NOT NULL DEFAULT 0,
    "overtimeHours" INTEGER NOT NULL DEFAULT 0,
    "fridayWorkDays" INTEGER NOT NULL DEFAULT 0,
    "holidayWorkDays" INTEGER NOT NULL DEFAULT 0,
    "missionDays" INTEGER NOT NULL DEFAULT 0,
    "jobWage" DOUBLE PRECISION NOT NULL,
    "seniority" DOUBLE PRECISION NOT NULL,
    "baseWage" DOUBLE PRECISION NOT NULL,
    "monthlySalary" DOUBLE PRECISION NOT NULL,
    "workerBenefit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "housingBenefit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "childrenCount" INTEGER NOT NULL DEFAULT 0,
    "childrenBenefit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "overtimeAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "marriageBenefit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "attractionBonus" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "attraction45" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "attraction35" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "fridayWorkAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "holidayWorkAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "missionAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "miscellaneous" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "foodSupplement" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "foodAllowance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sportsAllowance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "transportAllowance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "schoolAllowance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "kindergartenAllowance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "birthBonus" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "religiousBonus" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gasCardTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "bonCardTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "culturalBonus" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gasCardGrandTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gasCardTax" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gasCardNet" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalIncome" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "incomeTax" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "socialInsurance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "assistance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "clothingDeduction" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "alimony" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "childSupport" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "supplementaryInsuranceVoluntary" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "supplementaryInsuranceCommitted" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalDeductions" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "netPay" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "eidBonus" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "seniorityBonus" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "bankAccount" TEXT,
    "notes" TEXT,
    "imageUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PayrollItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable: PayrollConfig (idempotent)
CREATE TABLE IF NOT EXISTS "PayrollConfig" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "workerBenefitMonthly" DOUBLE PRECISION NOT NULL DEFAULT 22000000,
    "housingBenefitMonthly" DOUBLE PRECISION NOT NULL DEFAULT 9000000,
    "childBenefitMonthly" DOUBLE PRECISION NOT NULL DEFAULT 10390968,
    "marriageBenefitMonthly" DOUBLE PRECISION NOT NULL DEFAULT 5000000,
    "foodSupplementBase" DOUBLE PRECISION NOT NULL DEFAULT 20680000,
    "foodAllowanceBase" DOUBLE PRECISION NOT NULL DEFAULT 7920000,
    "sportsAllowanceSingle" DOUBLE PRECISION NOT NULL DEFAULT 7200000,
    "sportsAllowanceMarried" DOUBLE PRECISION NOT NULL DEFAULT 18000000,
    "transportAllowanceCity" DOUBLE PRECISION NOT NULL DEFAULT 2400000,
    "bonCardMonthly" DOUBLE PRECISION NOT NULL DEFAULT 58800000,
    "gasCardTaxRate" DOUBLE PRECISION NOT NULL DEFAULT 0.1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PayrollConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex (idempotent)
CREATE UNIQUE INDEX IF NOT EXISTS "MonthlyPayroll_contractId_month_year_key" ON "MonthlyPayroll"("contractId", "month", "year");
CREATE INDEX IF NOT EXISTS "MonthlyPayroll_contractId_idx" ON "MonthlyPayroll"("contractId");
CREATE INDEX IF NOT EXISTS "MonthlyPayroll_month_year_idx" ON "MonthlyPayroll"("month", "year");
CREATE INDEX IF NOT EXISTS "MonthlyPayroll_status_idx" ON "MonthlyPayroll"("status");

CREATE UNIQUE INDEX IF NOT EXISTS "PayrollItem_monthlyPayrollId_personnelId_key" ON "PayrollItem"("monthlyPayrollId", "personnelId");
CREATE INDEX IF NOT EXISTS "PayrollItem_monthlyPayrollId_idx" ON "PayrollItem"("monthlyPayrollId");
CREATE INDEX IF NOT EXISTS "PayrollItem_personnelId_idx" ON "PayrollItem"("personnelId");

CREATE UNIQUE INDEX IF NOT EXISTS "PayrollConfig_contractId_key" ON "PayrollConfig"("contractId");
CREATE INDEX IF NOT EXISTS "PayrollConfig_contractId_idx" ON "PayrollConfig"("contractId");

-- AddForeignKey (idempotent)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'MonthlyPayroll_contractId_fkey') THEN
        ALTER TABLE "MonthlyPayroll" ADD CONSTRAINT "MonthlyPayroll_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "PayrollContract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PayrollItem_monthlyPayrollId_fkey') THEN
        ALTER TABLE "PayrollItem" ADD CONSTRAINT "PayrollItem_monthlyPayrollId_fkey" FOREIGN KEY ("monthlyPayrollId") REFERENCES "MonthlyPayroll"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PayrollItem_personnelId_fkey') THEN
        ALTER TABLE "PayrollItem" ADD CONSTRAINT "PayrollItem_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "PayrollPersonnel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PayrollConfig_contractId_fkey') THEN
        ALTER TABLE "PayrollConfig" ADD CONSTRAINT "PayrollConfig_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "PayrollContract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;
