
-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "beneficiaryId" TEXT,
ADD COLUMN     "customerAmount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "discountAmount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "eligibleAmount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "sponsorAmount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "SponsorCompany" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SponsorCompany_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SponsorAgreement" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sponsorCompanyId" TEXT NOT NULL,
    "exhibitionId" TEXT,
    "companyPercent" INTEGER NOT NULL DEFAULT 40,
    "discountPercent" INTEGER NOT NULL DEFAULT 20,
    "ceilingPerPerson" INTEGER NOT NULL DEFAULT 5000000,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SponsorAgreement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SponsorBeneficiary" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sponsorCompanyId" TEXT NOT NULL,
    "exhibitionId" TEXT NOT NULL,
    "nationalId" TEXT NOT NULL,
    "fullName" TEXT,
    "usedCeiling" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SponsorBeneficiary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SponsorCompany_organizationId_idx" ON "SponsorCompany"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "SponsorCompany_organizationId_name_key" ON "SponsorCompany"("organizationId", "name");

-- CreateIndex
CREATE INDEX "SponsorAgreement_organizationId_exhibitionId_idx" ON "SponsorAgreement"("organizationId", "exhibitionId");

-- CreateIndex
CREATE INDEX "SponsorAgreement_sponsorCompanyId_idx" ON "SponsorAgreement"("sponsorCompanyId");

-- CreateIndex
CREATE INDEX "SponsorBeneficiary_sponsorCompanyId_idx" ON "SponsorBeneficiary"("sponsorCompanyId");

-- CreateIndex
CREATE UNIQUE INDEX "SponsorBeneficiary_organizationId_exhibitionId_nationalId_key" ON "SponsorBeneficiary"("organizationId", "exhibitionId", "nationalId");

-- CreateIndex
CREATE INDEX "Invoice_beneficiaryId_idx" ON "Invoice"("beneficiaryId");

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_beneficiaryId_fkey" FOREIGN KEY ("beneficiaryId") REFERENCES "SponsorBeneficiary"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SponsorCompany" ADD CONSTRAINT "SponsorCompany_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SponsorAgreement" ADD CONSTRAINT "SponsorAgreement_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SponsorAgreement" ADD CONSTRAINT "SponsorAgreement_sponsorCompanyId_fkey" FOREIGN KEY ("sponsorCompanyId") REFERENCES "SponsorCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SponsorAgreement" ADD CONSTRAINT "SponsorAgreement_exhibitionId_fkey" FOREIGN KEY ("exhibitionId") REFERENCES "Exhibition"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SponsorBeneficiary" ADD CONSTRAINT "SponsorBeneficiary_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SponsorBeneficiary" ADD CONSTRAINT "SponsorBeneficiary_sponsorCompanyId_fkey" FOREIGN KEY ("sponsorCompanyId") REFERENCES "SponsorCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SponsorBeneficiary" ADD CONSTRAINT "SponsorBeneficiary_exhibitionId_fkey" FOREIGN KEY ("exhibitionId") REFERENCES "Exhibition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
