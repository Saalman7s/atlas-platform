-- CreateEnum
CREATE TYPE "PurchaseRequestStatus" AS ENUM ('PENDING', 'TERMS_SET', 'PERSONNEL_CONFIRMED', 'DELIVERED', 'DELIVERY_CONFIRMED', 'COMPLETED', 'REJECTED', 'CANCELLED');

-- DropForeignKey
ALTER TABLE "Introduction" DROP CONSTRAINT "Introduction_creditRequestId_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "IntroductionRequest" DROP CONSTRAINT IF EXISTS "IntroductionRequest_createdById_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "IntroductionRequest" DROP CONSTRAINT IF EXISTS "IntroductionRequest_creditRequestId_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "IntroductionRequest" DROP CONSTRAINT IF EXISTS "IntroductionRequest_introductionId_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "IntroductionRequest" DROP CONSTRAINT IF EXISTS "IntroductionRequest_organizationId_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "IntroductionRequest" DROP CONSTRAINT IF EXISTS "IntroductionRequest_personnelId_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "IntroductionRequest" DROP CONSTRAINT IF EXISTS "IntroductionRequest_reviewedById_fkey";

-- DropForeignKey
ALTER TABLE IF EXISTS "IntroductionRequest" DROP CONSTRAINT IF EXISTS "IntroductionRequest_supplierId_fkey";

-- AlterTable
ALTER TABLE "Introduction" DROP COLUMN IF EXISTS "creditRequestId",
ADD COLUMN     "purchaseRequestId" TEXT;

-- DropTable
DROP TABLE IF EXISTS "IntroductionRequest";

-- DropEnum
DO $$ BEGIN IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'IntroductionRequestStatus') THEN DROP TYPE "IntroductionRequestStatus"; END IF; END $$;

-- CreateTable
CREATE TABLE "PurchaseRequest" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "personnelId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "creditRequestId" TEXT NOT NULL,
    "requestNote" TEXT,
    "status" "PurchaseRequestStatus" NOT NULL DEFAULT 'PENDING',
    "totalAmount" DECIMAL(15,0),
    "downPayment" DECIMAL(15,0) DEFAULT 0,
    "installmentCount" INTEGER,
    "installmentValue" DECIMAL(15,0),
    "termsSetAt" TIMESTAMP(3),
    "termsSetById" TEXT,
    "personnelConfirmedAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "deliveredById" TEXT,
    "deliveryConfirmedAt" TIMESTAMP(3),
    "rejectionNote" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PurchaseRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PurchaseRequest_organizationId_idx" ON "PurchaseRequest"("organizationId");

-- CreateIndex
CREATE INDEX "PurchaseRequest_status_idx" ON "PurchaseRequest"("status");

-- CreateIndex
CREATE INDEX "PurchaseRequest_personnelId_idx" ON "PurchaseRequest"("personnelId");

-- CreateIndex
CREATE INDEX "PurchaseRequest_creditRequestId_idx" ON "PurchaseRequest"("creditRequestId");

-- AddForeignKey
ALTER TABLE "Introduction" ADD CONSTRAINT "Introduction_purchaseRequestId_fkey" FOREIGN KEY ("purchaseRequestId") REFERENCES "PurchaseRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "Personnel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_creditRequestId_fkey" FOREIGN KEY ("creditRequestId") REFERENCES "CreditRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_termsSetById_fkey" FOREIGN KEY ("termsSetById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_deliveredById_fkey" FOREIGN KEY ("deliveredById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
