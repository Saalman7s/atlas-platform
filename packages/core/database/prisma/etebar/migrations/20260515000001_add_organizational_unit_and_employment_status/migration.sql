-- CreateEnum: EmploymentStatus
DO $$ BEGIN
 CREATE TYPE "EmploymentStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'TERMINATED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateEnum: PermanentType
DO $$ BEGIN
 CREATE TYPE "PermanentType" AS ENUM ('PERMANENT', 'CONTRACT', 'TEMPORARY', 'PROBATION');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateEnum: ImportStatus
DO $$ BEGIN
 CREATE TYPE "ImportStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- AlterEnum: Update EmploymentType
ALTER TYPE "EmploymentType" ADD VALUE IF NOT EXISTS 'THIRD_PARTY';

-- CreateTable: OrganizationalUnit
CREATE TABLE IF NOT EXISTS "OrganizationalUnit" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "parentId" TEXT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "level" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganizationalUnit_pkey" PRIMARY KEY ("id")
);

-- CreateTable: CreditImport
CREATE TABLE IF NOT EXISTS "CreditImport" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "status" "ImportStatus" NOT NULL DEFAULT 'PENDING',
    "totalRows" INTEGER NOT NULL DEFAULT 0,
    "successCount" INTEGER NOT NULL DEFAULT 0,
    "failureCount" INTEGER NOT NULL DEFAULT 0,
    "errorLog" JSONB,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreditImport_pkey" PRIMARY KEY ("id")
);

-- AlterTable: Personnel - Add new columns
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "organizationalUnitId" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "permanentType" "PermanentType";
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "employmentStatus" "EmploymentStatus" NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "isCooperativeMember" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "workCity" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "cardNumber" TEXT;

-- AlterTable: Personnel - Make columns nullable
ALTER TABLE "Personnel" ALTER COLUMN "personnelCode" DROP NOT NULL;
ALTER TABLE "Personnel" ALTER COLUMN "nationalCode" DROP NOT NULL;
ALTER TABLE "Personnel" ALTER COLUMN "mobile" DROP NOT NULL;
ALTER TABLE "Personnel" ALTER COLUMN "gender" DROP NOT NULL;
ALTER TABLE "Personnel" ALTER COLUMN "gender" DROP DEFAULT;
ALTER TABLE "Personnel" ALTER COLUMN "employmentType" DROP NOT NULL;
ALTER TABLE "Personnel" ALTER COLUMN "employmentType" DROP DEFAULT;

-- AlterTable: Personnel - Remove old column
ALTER TABLE "Personnel" DROP COLUMN IF EXISTS "department";

-- AlterTable: Installment - Make serviceFee required
ALTER TABLE "Installment" ALTER COLUMN "serviceFee" SET NOT NULL;

-- CreateIndex: OrganizationalUnit
CREATE UNIQUE INDEX IF NOT EXISTS "OrganizationalUnit_organizationId_code_key" ON "OrganizationalUnit"("organizationId", "code");
CREATE INDEX IF NOT EXISTS "OrganizationalUnit_organizationId_idx" ON "OrganizationalUnit"("organizationId");
CREATE INDEX IF NOT EXISTS "OrganizationalUnit_parentId_idx" ON "OrganizationalUnit"("parentId");
CREATE INDEX IF NOT EXISTS "OrganizationalUnit_isActive_idx" ON "OrganizationalUnit"("isActive");

-- CreateIndex: CreditImport
CREATE INDEX IF NOT EXISTS "CreditImport_organizationId_idx" ON "CreditImport"("organizationId");
CREATE INDEX IF NOT EXISTS "CreditImport_uploadedById_idx" ON "CreditImport"("uploadedById");
CREATE INDEX IF NOT EXISTS "CreditImport_status_idx" ON "CreditImport"("status");
CREATE INDEX IF NOT EXISTS "CreditImport_uploadedAt_idx" ON "CreditImport"("uploadedAt");

-- CreateIndex: Personnel
CREATE INDEX IF NOT EXISTS "Personnel_organizationalUnitId_idx" ON "Personnel"("organizationalUnitId");
CREATE INDEX IF NOT EXISTS "Personnel_employmentType_idx" ON "Personnel"("employmentType");
CREATE INDEX IF NOT EXISTS "Personnel_workCity_idx" ON "Personnel"("workCity");

-- AddForeignKey: OrganizationalUnit
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'OrganizationalUnit_organizationId_fkey'
    ) THEN
        ALTER TABLE "OrganizationalUnit" ADD CONSTRAINT "OrganizationalUnit_organizationId_fkey" 
        FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'OrganizationalUnit_parentId_fkey'
    ) THEN
        ALTER TABLE "OrganizationalUnit" ADD CONSTRAINT "OrganizationalUnit_parentId_fkey" 
        FOREIGN KEY ("parentId") REFERENCES "OrganizationalUnit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: CreditImport
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'CreditImport_organizationId_fkey'
    ) THEN
        ALTER TABLE "CreditImport" ADD CONSTRAINT "CreditImport_organizationId_fkey" 
        FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'CreditImport_uploadedById_fkey'
    ) THEN
        ALTER TABLE "CreditImport" ADD CONSTRAINT "CreditImport_uploadedById_fkey" 
        FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: Personnel.organizationalUnitId
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'Personnel_organizationalUnitId_fkey'
    ) THEN
        ALTER TABLE "Personnel" ADD CONSTRAINT "Personnel_organizationalUnitId_fkey" 
        FOREIGN KEY ("organizationalUnitId") REFERENCES "OrganizationalUnit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
