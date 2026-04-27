-- DropForeignKey
ALTER TABLE "Payslip" DROP CONSTRAINT "Payslip_personnelId_fkey";

-- DropForeignKey
ALTER TABLE "Payslip" DROP CONSTRAINT "Payslip_uploadedById_fkey";

-- DropTable
DROP TABLE "Payslip";
