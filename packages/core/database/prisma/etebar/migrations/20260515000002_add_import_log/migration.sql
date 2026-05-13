-- CreateEnum: ImportType
DO $$ BEGIN
 CREATE TYPE "ImportType" AS ENUM ('PERSONNEL', 'CREDIT', 'SUPPLIER', 'EXPENSE', 'STORE');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- CreateTable: ImportLog
CREATE TABLE IF NOT EXISTS "ImportLog" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "type" "ImportType" NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "status" "ImportStatus" NOT NULL DEFAULT 'PENDING',
    "uploadedById" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "totalRows" INTEGER NOT NULL DEFAULT 0,
    "successCount" INTEGER NOT NULL DEFAULT 0,
    "failureCount" INTEGER NOT NULL DEFAULT 0,
    "summary" JSONB,
    "errors" JSONB,

    CONSTRAINT "ImportLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ImportLog_organizationId_idx" ON "ImportLog"("organizationId");
CREATE INDEX IF NOT EXISTS "ImportLog_uploadedById_idx" ON "ImportLog"("uploadedById");
CREATE INDEX IF NOT EXISTS "ImportLog_type_idx" ON "ImportLog"("type");
CREATE INDEX IF NOT EXISTS "ImportLog_status_idx" ON "ImportLog"("status");
CREATE INDEX IF NOT EXISTS "ImportLog_uploadedAt_idx" ON "ImportLog"("uploadedAt");

-- AddForeignKey
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ImportLog_organizationId_fkey'
    ) THEN
        ALTER TABLE "ImportLog" ADD CONSTRAINT "ImportLog_organizationId_fkey" 
        FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ImportLog_uploadedById_fkey'
    ) THEN
        ALTER TABLE "ImportLog" ADD CONSTRAINT "ImportLog_uploadedById_fkey" 
        FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;
