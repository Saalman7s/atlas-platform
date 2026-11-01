-- DropIndex
DROP INDEX "ChatConversation_consoleStation_consoleShortId_idx";

-- AlterTable
ALTER TABLE "ChatConversation" ADD COLUMN     "consoleInstance" TEXT;

-- CreateIndex
CREATE INDEX "ChatConversation_consoleInstance_consoleStation_consoleShor_idx" ON "ChatConversation"("consoleInstance", "consoleStation", "consoleShortId");
