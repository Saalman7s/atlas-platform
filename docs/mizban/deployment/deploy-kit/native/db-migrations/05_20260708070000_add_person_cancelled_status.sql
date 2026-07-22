-- AlterEnum: PersonStatus - add CANCELLED (لغو ثبت اشتباه، جایگزین حذف فیزیکی)
ALTER TYPE "PersonStatus" ADD VALUE IF NOT EXISTS 'CANCELLED';

-- AlterTable: Person - cancelledAt
ALTER TABLE "Person" ADD COLUMN IF NOT EXISTS "cancelledAt" TIMESTAMP(3);
