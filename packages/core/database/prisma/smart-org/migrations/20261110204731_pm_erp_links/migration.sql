-- CreateTable
CREATE TABLE "ErpSiteLink" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "baseUrl" TEXT NOT NULL,
    "hostHeader" TEXT,
    "provisionerKey" TEXT NOT NULL,
    "provisionerSecretEnc" TEXT NOT NULL,
    "webhookSecretEnc" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ErpSiteLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ErpUserLink" (
    "id" TEXT NOT NULL,
    "membershipId" TEXT NOT NULL,
    "erpUser" TEXT NOT NULL,
    "apiKey" TEXT NOT NULL,
    "apiSecretEnc" TEXT NOT NULL,
    "provisionedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "ErpUserLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ErpSiteLink_workspaceId_key" ON "ErpSiteLink"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "ErpUserLink_membershipId_key" ON "ErpUserLink"("membershipId");

-- CreateIndex
CREATE INDEX "ErpUserLink_erpUser_idx" ON "ErpUserLink"("erpUser");

-- AddForeignKey
ALTER TABLE "ErpSiteLink" ADD CONSTRAINT "ErpSiteLink_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ErpUserLink" ADD CONSTRAINT "ErpUserLink_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "Membership"("id") ON DELETE CASCADE ON UPDATE CASCADE;
