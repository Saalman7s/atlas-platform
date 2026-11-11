-- CreateEnum
CREATE TYPE "MessengerPlatform" AS ENUM ('BALE', 'RUBIKA');

-- CreateEnum
CREATE TYPE "LoginCodeChannel" AS ENUM ('SMS', 'BALE', 'RUBIKA');

-- AlterTable
ALTER TABLE "Workspace" ADD COLUMN     "loginCodeChannel" "LoginCodeChannel" NOT NULL DEFAULT 'SMS';

-- CreateTable
CREATE TABLE "MessengerLink" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "platform" "MessengerPlatform" NOT NULL,
    "chatId" TEXT NOT NULL,
    "linkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),

    CONSTRAINT "MessengerLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessengerLinkToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "platform" "MessengerPlatform" NOT NULL,
    "payload" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessengerLinkToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessengerCursor" (
    "platform" "MessengerPlatform" NOT NULL,
    "offset" BIGINT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MessengerCursor_pkey" PRIMARY KEY ("platform")
);

-- CreateIndex
CREATE UNIQUE INDEX "MessengerLink_userId_platform_key" ON "MessengerLink"("userId", "platform");

-- CreateIndex
CREATE UNIQUE INDEX "MessengerLink_platform_chatId_key" ON "MessengerLink"("platform", "chatId");

-- CreateIndex
CREATE UNIQUE INDEX "MessengerLinkToken_payload_key" ON "MessengerLinkToken"("payload");

-- CreateIndex
CREATE INDEX "MessengerLinkToken_userId_idx" ON "MessengerLinkToken"("userId");

-- CreateIndex
CREATE INDEX "MessengerLinkToken_expiresAt_idx" ON "MessengerLinkToken"("expiresAt");

-- AddForeignKey
ALTER TABLE "MessengerLink" ADD CONSTRAINT "MessengerLink_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessengerLinkToken" ADD CONSTRAINT "MessengerLinkToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- DataMigration: تصمیم سعید (SMO-M53) — کد ورود aatilis از راه بات بله، نه پیامک.
-- idempotent: WHERE روی slug، هر بار اجرا همان نتیجه را می‌دهد.
UPDATE "Workspace" SET "loginCodeChannel" = 'BALE' WHERE "slug" = 'aatilis';
