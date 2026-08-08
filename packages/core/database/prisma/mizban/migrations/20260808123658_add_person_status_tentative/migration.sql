-- AlterEnum: افزودن وضعیت "مردد" (ثبت‌نام‌شده ولی هنوز قطعی نیست) کنار "قطعی" (REGISTERED)
ALTER TYPE "PersonStatus" ADD VALUE IF NOT EXISTS 'TENTATIVE';
