-- AlterTable: Personnel - Make employmentStatus nullable
ALTER TABLE "Personnel" ALTER COLUMN "employmentStatus" DROP NOT NULL;
