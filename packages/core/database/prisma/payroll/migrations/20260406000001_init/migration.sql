-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'PERSONNEL');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'OPERATOR',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayrollContract" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contractNumber" TEXT,
    "province" TEXT,
    "city" TEXT,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "managerUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PayrollContract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayrollPersonnel" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "nationalCode" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "personnelCode" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "joinDate" TIMESTAMP(3) NOT NULL,
    "leaveDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PayrollPersonnel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payslip" (
    "id" TEXT NOT NULL,
    "personnelId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "uploadType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'success',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Payslip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OTP" (
    "id" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OTP_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");
CREATE UNIQUE INDEX "PayrollPersonnel_nationalCode_key" ON "PayrollPersonnel"("nationalCode");
CREATE UNIQUE INDEX "PayrollPersonnel_mobile_key" ON "PayrollPersonnel"("mobile");
CREATE UNIQUE INDEX "Payslip_personnelId_month_year_key" ON "Payslip"("personnelId", "month", "year");
CREATE INDEX "PayrollContract_managerUserId_idx" ON "PayrollContract"("managerUserId");
CREATE INDEX "PayrollContract_isActive_idx" ON "PayrollContract"("isActive");
CREATE INDEX "PayrollPersonnel_contractId_idx" ON "PayrollPersonnel"("contractId");
CREATE INDEX "PayrollPersonnel_nationalCode_idx" ON "PayrollPersonnel"("nationalCode");
CREATE INDEX "PayrollPersonnel_personnelCode_idx" ON "PayrollPersonnel"("personnelCode");
CREATE INDEX "PayrollPersonnel_mobile_idx" ON "PayrollPersonnel"("mobile");
CREATE INDEX "PayrollPersonnel_isActive_idx" ON "PayrollPersonnel"("isActive");
CREATE INDEX "Payslip_personnelId_idx" ON "Payslip"("personnelId");
CREATE INDEX "Payslip_month_year_idx" ON "Payslip"("month", "year");
CREATE INDEX "Payslip_uploadedById_idx" ON "Payslip"("uploadedById");
CREATE INDEX "OTP_mobile_idx" ON "OTP"("mobile");
CREATE INDEX "OTP_expiresAt_idx" ON "OTP"("expiresAt");

-- AddForeignKey
ALTER TABLE "PayrollContract" ADD CONSTRAINT "PayrollContract_managerUserId_fkey" FOREIGN KEY ("managerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PayrollPersonnel" ADD CONSTRAINT "PayrollPersonnel_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "PayrollContract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Payslip" ADD CONSTRAINT "Payslip_personnelId_fkey" FOREIGN KEY ("personnelId") REFERENCES "PayrollPersonnel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Payslip" ADD CONSTRAINT "Payslip_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
