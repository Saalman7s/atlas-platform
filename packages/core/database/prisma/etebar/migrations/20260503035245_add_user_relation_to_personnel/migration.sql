-- AlterTable Personnel: Add userId field (nullable for backward compatibility)
ALTER TABLE "Personnel" ADD COLUMN "userId" TEXT;

-- CreateIndex: Unique constraint on userId
CREATE UNIQUE INDEX "Personnel_userId_key" ON "Personnel"("userId");

-- AddForeignKey: Link Personnel to User
ALTER TABLE "Personnel" ADD CONSTRAINT "Personnel_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
