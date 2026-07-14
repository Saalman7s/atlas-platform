-- AlterTable
ALTER TABLE "design_orders" DROP COLUMN "zarinpalRef",
DROP COLUMN "zarinpalTrack",
ADD COLUMN     "zibalRefNumber" TEXT,
ADD COLUMN     "zibalTrackId" TEXT;

-- AlterTable
ALTER TABLE "plugin_purchases" DROP COLUMN "zarinpalRef",
DROP COLUMN "zarinpalTrack",
ADD COLUMN     "zibalRefNumber" TEXT,
ADD COLUMN     "zibalTrackId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "design_orders_zibalTrackId_key" ON "design_orders"("zibalTrackId");

-- CreateIndex
CREATE UNIQUE INDEX "plugin_purchases_zibalTrackId_key" ON "plugin_purchases"("zibalTrackId");

