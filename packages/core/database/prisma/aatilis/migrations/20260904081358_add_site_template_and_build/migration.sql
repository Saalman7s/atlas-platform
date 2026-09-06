-- CreateEnum
CREATE TYPE "BuildStatus" AS ENUM ('QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED');

-- CreateTable
CREATE TABLE "site_templates" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "businessTypes" TEXT[],
    "themeSlug" TEXT NOT NULL,
    "requiredPlugins" TEXT[],
    "previewUrl" TEXT,
    "storageKey" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_builds" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "spec" JSONB NOT NULL,
    "status" "BuildStatus" NOT NULL DEFAULT 'QUEUED',
    "appliedSteps" JSONB NOT NULL DEFAULT '[]',
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_builds_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "site_templates_slug_key" ON "site_templates"("slug");

-- CreateIndex
CREATE INDEX "site_builds_siteId_idx" ON "site_builds"("siteId");

-- CreateIndex
CREATE INDEX "site_builds_status_idx" ON "site_builds"("status");

-- AddForeignKey
ALTER TABLE "site_builds" ADD CONSTRAINT "site_builds_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "sites"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_builds" ADD CONSTRAINT "site_builds_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "site_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
