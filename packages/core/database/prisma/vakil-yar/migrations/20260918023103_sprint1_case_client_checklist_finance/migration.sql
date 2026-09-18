-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');

-- AlterTable
ALTER TABLE "Case" ADD COLUMN     "archiveNumber" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "closureYear" INTEGER,
ADD COLUMN     "entryYear" INTEGER,
ADD COLUMN     "internalNumber" TEXT,
ADD COLUMN     "judicialComplex" TEXT,
ADD COLUMN     "representationMode" TEXT,
ADD COLUMN     "result" TEXT,
ADD COLUMN     "roleInCase" TEXT;

-- AlterTable
ALTER TABLE "ChecklistItem" ADD COLUMN     "assignedByMembershipId" TEXT,
ADD COLUMN     "caseId" TEXT;

-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "firstName" TEXT,
ADD COLUMN     "gender" "Gender",
ADD COLUMN     "lastName" TEXT;

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "category" TEXT,
ADD COLUMN     "clientId" TEXT;

-- CreateIndex
CREATE INDEX "Case_tenantId_judicialComplex_idx" ON "Case"("tenantId", "judicialComplex");

-- CreateIndex
CREATE INDEX "Case_tenantId_city_idx" ON "Case"("tenantId", "city");

-- CreateIndex
CREATE INDEX "Case_tenantId_entryYear_idx" ON "Case"("tenantId", "entryYear");

-- CreateIndex
CREATE INDEX "ChecklistItem_caseId_idx" ON "ChecklistItem"("caseId");

-- CreateIndex
CREATE INDEX "ChecklistItem_assignedByMembershipId_idx" ON "ChecklistItem"("assignedByMembershipId");

-- CreateIndex
CREATE INDEX "Transaction_clientId_idx" ON "Transaction"("clientId");

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistItem" ADD CONSTRAINT "ChecklistItem_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistItem" ADD CONSTRAINT "ChecklistItem_assignedByMembershipId_fkey" FOREIGN KEY ("assignedByMembershipId") REFERENCES "Membership"("id") ON DELETE SET NULL ON UPDATE CASCADE;
