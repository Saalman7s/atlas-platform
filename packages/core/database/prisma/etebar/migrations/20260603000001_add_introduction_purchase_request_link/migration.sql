-- AlterTable: Introduction - restore purchaseRequestId link to PurchaseRequest
ALTER TABLE "Introduction" ADD COLUMN IF NOT EXISTS "purchaseRequestId" TEXT;

-- CreateIndex: one introduction per purchase request
CREATE UNIQUE INDEX IF NOT EXISTS "Introduction_purchaseRequestId_key" ON "Introduction"("purchaseRequestId");

-- CreateIndex: unique archive number per organization
CREATE UNIQUE INDEX IF NOT EXISTS "Introduction_organizationId_introNumber_key" ON "Introduction"("organizationId", "introNumber");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'Introduction_purchaseRequestId_fkey'
    ) THEN
        ALTER TABLE "Introduction" ADD CONSTRAINT "Introduction_purchaseRequestId_fkey"
        FOREIGN KEY ("purchaseRequestId") REFERENCES "PurchaseRequest"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
