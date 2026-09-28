-- فاز ۲۴ گام ۳ — کارت ۲۳: ReportDefinition (ت۳۴..ت۳۶، ت۳۹). یک ردیف per سازمان،
-- عمداً بدون bookSetId (ت۳۶). createdById/isShared از همین حالا می‌آیند (س۳، تلهٔ ۱۰) —
-- توضیح کامل بالای مدل در schema.prisma.

-- CreateTable
CREATE TABLE "ReportDefinition" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "dataset" TEXT NOT NULL,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "parameters" JSONB NOT NULL,
    "columns" JSONB NOT NULL,
    "grouping" JSONB,
    "sort" JSONB,
    "createdById" TEXT,
    "isShared" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReportDefinition_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ReportDefinition_organizationId_idx" ON "ReportDefinition"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "ReportDefinition_organizationId_key_key" ON "ReportDefinition"("organizationId", "key");

-- AddForeignKey
ALTER TABLE "ReportDefinition" ADD CONSTRAINT "ReportDefinition_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReportDefinition" ADD CONSTRAINT "ReportDefinition_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
