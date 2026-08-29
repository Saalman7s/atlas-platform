-- CreateTable
CREATE TABLE "product_sources" (
    "id" SERIAL NOT NULL,
    "barcode" TEXT NOT NULL,
    "site" TEXT NOT NULL,
    "rawName" TEXT NOT NULL DEFAULT '',
    "rawCategory" TEXT NOT NULL DEFAULT '',
    "categoryPath" TEXT NOT NULL DEFAULT '',
    "brand" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT NOT NULL DEFAULT '',
    "productUrl" TEXT NOT NULL DEFAULT '',
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_sources_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "product_sources_barcode_idx" ON "product_sources"("barcode");

-- CreateIndex
CREATE INDEX "product_sources_site_idx" ON "product_sources"("site");

-- CreateIndex
CREATE UNIQUE INDEX "product_sources_barcode_site_key" ON "product_sources"("barcode", "site");
