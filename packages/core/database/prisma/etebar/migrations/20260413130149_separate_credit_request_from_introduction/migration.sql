/*
  Warnings:

  - You are about to drop the column `requestDate` on the `CreditRequest` table. All the data in the column will be lost.
  - You are about to drop the column `supplierId` on the `CreditRequest` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "CreditRequest" DROP CONSTRAINT "CreditRequest_supplierId_fkey";

-- DropIndex
DROP INDEX "Contract_endDate_idx";

-- DropIndex
DROP INDEX "Contract_supplierId_idx";

-- DropIndex
DROP INDEX "CreditRequest_supplierId_idx";

-- DropIndex
DROP INDEX "Installment_invoiceDate_idx";

-- DropIndex
DROP INDEX "Installment_supplierId_idx";

-- DropIndex
DROP INDEX "Introduction_creditRequestId_key";

-- DropIndex
DROP INDEX "Introduction_expiryDate_idx";

-- DropIndex
DROP INDEX "Introduction_organizationId_introNumber_key";

-- DropIndex
DROP INDEX "Introduction_supplierId_idx";

-- DropIndex
DROP INDEX "SupplierImport_supplierId_idx";

-- AlterTable
ALTER TABLE "CreditRequest" DROP COLUMN "requestDate",
DROP COLUMN "supplierId";

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "bankAccount" TEXT,
ADD COLUMN     "bankName" TEXT;

-- AlterTable
ALTER TABLE "Introduction" ADD COLUMN     "monthlyLimitText" TEXT;
