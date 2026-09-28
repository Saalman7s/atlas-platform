-- فاز ۲۴ گام ۳ — کارت ۳۳: ReportDefinition.status (ت۵۳). ALTER additive روی جدولی که
-- امروز صفر ردیف دارد (تلهٔ ۱۰ هنوز گاز نمی‌گیرد) — توضیح کامل بالای مدل در
-- schema.prisma. isShared دست‌نخورده می‌ماند؛ status محور جداگانه‌ای است.

-- CreateEnum
CREATE TYPE "ReportDefinitionStatus" AS ENUM ('DRAFT', 'FINAL');

-- AlterTable
ALTER TABLE "ReportDefinition" ADD COLUMN     "status" "ReportDefinitionStatus" NOT NULL DEFAULT 'FINAL';
