-- CreateEnum
CREATE TYPE "PostStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'PUBLISHED');

-- CreateTable
CREATE TABLE "LawyerPost" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "excerpt" TEXT,
    "contentHtml" TEXT NOT NULL,
    "coverUrl" TEXT,
    "status" "PostStatus" NOT NULL DEFAULT 'DRAFT',
    "metaTitle" TEXT,
    "metaDescription" TEXT,
    "rejectedReason" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LawyerPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PostReviewLog" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "action" "ProfileReviewAction" NOT NULL,
    "reason" TEXT,
    "reviewedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PostReviewLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LawyerPost_status_idx" ON "LawyerPost"("status");

-- CreateIndex
CREATE INDEX "LawyerPost_tenantId_idx" ON "LawyerPost"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "LawyerPost_profileId_slug_key" ON "LawyerPost"("profileId", "slug");

-- CreateIndex
CREATE INDEX "PostReviewLog_postId_idx" ON "PostReviewLog"("postId");

-- AddForeignKey
ALTER TABLE "LawyerPost" ADD CONSTRAINT "LawyerPost_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LawyerPost" ADD CONSTRAINT "LawyerPost_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "LawyerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostReviewLog" ADD CONSTRAINT "PostReviewLog_postId_fkey" FOREIGN KEY ("postId") REFERENCES "LawyerPost"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
