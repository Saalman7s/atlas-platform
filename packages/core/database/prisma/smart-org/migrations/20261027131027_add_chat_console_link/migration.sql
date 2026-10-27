-- AlterTable
ALTER TABLE "ChatConversation" ADD COLUMN     "consoleShortId" TEXT,
ADD COLUMN     "consoleStation" TEXT;

-- CreateIndex
CREATE INDEX "ChatConversation_consoleStation_consoleShortId_idx" ON "ChatConversation"("consoleStation", "consoleShortId");
