-- AlterEnum: Remove unused values from PurchaseRequestStatus
ALTER TYPE "PurchaseRequestStatus" RENAME TO "PurchaseRequestStatus_old";
CREATE TYPE "PurchaseRequestStatus" AS ENUM ('PENDING', 'TERMS_SET', 'CONFIRMED', 'COMPLETED', 'REJECTED');
ALTER TABLE "PurchaseRequest" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "PurchaseRequest" ALTER COLUMN "status" TYPE "PurchaseRequestStatus" USING ("status"::text::"PurchaseRequestStatus");
ALTER TABLE "PurchaseRequest" ALTER COLUMN "status" SET DEFAULT 'PENDING';
DROP TYPE "PurchaseRequestStatus_old";

-- AlterTable: PurchaseRequest - Remove creditRequestId and old delivery fields
ALTER TABLE "PurchaseRequest" DROP COLUMN IF EXISTS "creditRequestId";
ALTER TABLE "PurchaseRequest" DROP COLUMN IF EXISTS "deliveredAt";
ALTER TABLE "PurchaseRequest" DROP COLUMN IF EXISTS "deliveredById";
ALTER TABLE "PurchaseRequest" DROP COLUMN IF EXISTS "deliveryConfirmedAt";

-- AlterTable: PurchaseRequest - Add new fields
ALTER TABLE "PurchaseRequest" ADD COLUMN IF NOT EXISTS "monthAmount" DECIMAL(15,0) DEFAULT 0;
ALTER TABLE "PurchaseRequest" ADD COLUMN IF NOT EXISTS "serviceFee" DECIMAL(15,0) DEFAULT 0;
ALTER TABLE "PurchaseRequest" ADD COLUMN IF NOT EXISTS "invoiceNumber" TEXT;
ALTER TABLE "PurchaseRequest" ADD COLUMN IF NOT EXISTS "invoiceDate" TIMESTAMP(3);
ALTER TABLE "PurchaseRequest" ADD COLUMN IF NOT EXISTS "invoiceFileUrl" TEXT;
ALTER TABLE "PurchaseRequest" ADD COLUMN IF NOT EXISTS "completedAt" TIMESTAMP(3);
ALTER TABLE "PurchaseRequest" ADD COLUMN IF NOT EXISTS "completedById" TEXT;
ALTER TABLE "PurchaseRequest" ADD COLUMN IF NOT EXISTS "rejectedAt" TIMESTAMP(3);
ALTER TABLE "PurchaseRequest" ADD COLUMN IF NOT EXISTS "rejectedById" TEXT;

-- AlterTable: Installment - Add purchaseRequestId and serviceFee
ALTER TABLE "Installment" ADD COLUMN IF NOT EXISTS "purchaseRequestId" TEXT;
ALTER TABLE "Installment" ADD COLUMN IF NOT EXISTS "serviceFee" DECIMAL(15,0) DEFAULT 0;

-- AlterTable: Installment - Change default status to ACTIVE
ALTER TABLE "Installment" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';

-- CreateIndex: Unique constraint on Installment.purchaseRequestId
CREATE UNIQUE INDEX IF NOT EXISTS "Installment_purchaseRequestId_key" ON "Installment"("purchaseRequestId");

-- AddForeignKey: PurchaseRequest.completedById -> User
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'PurchaseRequest_completedById_fkey'
    ) THEN
        ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_completedById_fkey" 
        FOREIGN KEY ("completedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: PurchaseRequest.rejectedById -> User
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'PurchaseRequest_rejectedById_fkey'
    ) THEN
        ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_rejectedById_fkey" 
        FOREIGN KEY ("rejectedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: Installment.purchaseRequestId -> PurchaseRequest
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'Installment_purchaseRequestId_fkey'
    ) THEN
        ALTER TABLE "Installment" ADD CONSTRAINT "Installment_purchaseRequestId_fkey" 
        FOREIGN KEY ("purchaseRequestId") REFERENCES "PurchaseRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- DropIndex: Remove old creditRequestId index
DROP INDEX IF EXISTS "PurchaseRequest_creditRequestId_idx";

-- AlterTable: Introduction - Remove purchaseRequestId
ALTER TABLE "Introduction" DROP COLUMN IF EXISTS "purchaseRequestId";
