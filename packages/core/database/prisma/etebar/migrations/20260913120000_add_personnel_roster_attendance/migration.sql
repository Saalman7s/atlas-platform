-- CreateEnum
DO $$ BEGIN
 CREATE TYPE "RosterListType" AS ENUM ('PERMANENT', 'DIRECT_CONTRACT', 'CONTRACTOR', 'ATTENDANCE');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 CREATE TYPE "RosterStatus" AS ENUM ('NOT_LISTED', 'LISTED', 'REMOVED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'ABSENT', 'ON_MISSION');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "RosterImport" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "listType" "RosterListType" NOT NULL,
    "listDate" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "sheetName" TEXT NOT NULL,
    "totalRows" INTEGER NOT NULL,
    "createdCount" INTEGER NOT NULL,
    "updatedCount" INTEGER NOT NULL,
    "removedCount" INTEGER NOT NULL,
    "unmatchedCount" INTEGER NOT NULL,
    "errorCount" INTEGER NOT NULL,
    "report" JSONB NOT NULL,
    "importedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RosterImport_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "rosterStatus" "RosterStatus" NOT NULL DEFAULT 'NOT_LISTED';
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "rosterListType" "RosterListType";
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "rosterListDate" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "rosterImportId" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "attendanceStatus" "AttendanceStatus" NOT NULL DEFAULT 'PRESENT';
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "attendanceListDate" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "contractorName" TEXT;
ALTER TABLE "Personnel" ADD COLUMN IF NOT EXISTS "contractorContractNo" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RosterImport_organizationId_listType_createdAt_idx" ON "RosterImport"("organizationId", "listType", "createdAt");
CREATE INDEX IF NOT EXISTS "Personnel_rosterStatus_idx" ON "Personnel"("rosterStatus");
CREATE INDEX IF NOT EXISTS "Personnel_attendanceStatus_idx" ON "Personnel"("attendanceStatus");
