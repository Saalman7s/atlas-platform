-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "PersonType" AS ENUM ('GUEST', 'KHADEM');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- AlterTable: TenantSettings — بازه‌ی پیش‌فرض کارت خادمان
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "defaultKhademCardStart" INTEGER NOT NULL DEFAULT 1000;
ALTER TABLE "TenantSettings" ADD COLUMN IF NOT EXISTS "defaultKhademCardCount" INTEGER NOT NULL DEFAULT 200;

-- AlterTable: Event — بازه‌ی کارت خادمان این دوره
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "khademCardStart" INTEGER;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "khademCardEnd" INTEGER;

-- AlterTable: Person — groupId nullable + personType/isMinor/khademDepartmentId
ALTER TABLE "Person" ALTER COLUMN "groupId" DROP NOT NULL;
ALTER TABLE "Person" ADD COLUMN IF NOT EXISTS "personType" "PersonType" NOT NULL DEFAULT 'GUEST';
ALTER TABLE "Person" ADD COLUMN IF NOT EXISTS "isMinor" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Person" ADD COLUMN IF NOT EXISTS "khademDepartmentId" TEXT;

-- CreateTable: KhademDepartment
CREATE TABLE IF NOT EXISTS "KhademDepartment" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "parentId" TEXT,
    "name" TEXT NOT NULL,
    "supervisorId" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "KhademDepartment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "KhademDepartment_supervisorId_key" ON "KhademDepartment"("supervisorId");
CREATE INDEX IF NOT EXISTS "KhademDepartment_tenantId_active_idx" ON "KhademDepartment"("tenantId", "active");
CREATE INDEX IF NOT EXISTS "KhademDepartment_parentId_idx" ON "KhademDepartment"("parentId");
CREATE INDEX IF NOT EXISTS "Person_tenantId_eventId_personType_idx" ON "Person"("tenantId", "eventId", "personType");
CREATE INDEX IF NOT EXISTS "Person_khademDepartmentId_idx" ON "Person"("khademDepartmentId");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'KhademDepartment_parentId_fkey') THEN
        ALTER TABLE "KhademDepartment" ADD CONSTRAINT "KhademDepartment_parentId_fkey"
        FOREIGN KEY ("parentId") REFERENCES "KhademDepartment"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'KhademDepartment_supervisorId_fkey') THEN
        ALTER TABLE "KhademDepartment" ADD CONSTRAINT "KhademDepartment_supervisorId_fkey"
        FOREIGN KEY ("supervisorId") REFERENCES "Person"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Person_khademDepartmentId_fkey') THEN
        ALTER TABLE "Person" ADD CONSTRAINT "Person_khademDepartmentId_fkey"
        FOREIGN KEY ("khademDepartmentId") REFERENCES "KhademDepartment"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
