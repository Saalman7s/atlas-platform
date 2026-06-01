-- CreateTable
CREATE TABLE IF NOT EXISTS "PayrollColumnConfig" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "fieldName" TEXT NOT NULL,
    "fieldLabel" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "dataType" TEXT NOT NULL DEFAULT 'number',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "PayrollColumnConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "PayrollColumnConfig_contractId_fieldName_key" 
ON "PayrollColumnConfig"("contractId", "fieldName");

CREATE INDEX IF NOT EXISTS "PayrollColumnConfig_contractId_isActive_idx" 
ON "PayrollColumnConfig"("contractId", "isActive");

CREATE INDEX IF NOT EXISTS "PayrollColumnConfig_contractId_category_idx" 
ON "PayrollColumnConfig"("contractId", "category");

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'PayrollColumnConfig_contractId_fkey'
    ) THEN
        ALTER TABLE "PayrollColumnConfig" ADD CONSTRAINT "PayrollColumnConfig_contractId_fkey" 
        FOREIGN KEY ("contractId") REFERENCES "PayrollContract"("id") 
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
