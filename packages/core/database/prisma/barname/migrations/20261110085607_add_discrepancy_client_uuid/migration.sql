/*
  Warnings:

  - A unique constraint covering the columns `[clientUuid]` on the table `Discrepancy` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Discrepancy" ADD COLUMN     "clientUuid" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Discrepancy_clientUuid_key" ON "Discrepancy"("clientUuid");
