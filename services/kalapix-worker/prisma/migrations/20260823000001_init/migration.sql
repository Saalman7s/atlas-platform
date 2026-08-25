-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "taxonomy_terms" (
    "id" SERIAL NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT 'default',
    "kind" TEXT NOT NULL,
    "parentId" INTEGER,
    "nameFa" TEXT NOT NULL DEFAULT '',
    "rawTitle" TEXT NOT NULL DEFAULT '',
    "slug" TEXT NOT NULL DEFAULT '',
    "fullPath" TEXT NOT NULL DEFAULT '',
    "level" INTEGER NOT NULL DEFAULT 0,
    "source" TEXT NOT NULL DEFAULT '',
    "sourceUrl" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "taxonomy_terms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "taxonomy_maps" (
    "id" SERIAL NOT NULL,
    "siteId" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "wcTermId" INTEGER NOT NULL DEFAULT 0,
    "wcTermName" TEXT NOT NULL DEFAULT '',
    "taxonomyTermId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "taxonomy_maps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_terms" (
    "productId" INTEGER NOT NULL,
    "taxonomyTermId" INTEGER NOT NULL,

    CONSTRAINT "product_terms_pkey" PRIMARY KEY ("productId","taxonomyTermId")
);

-- CreateTable
CREATE TABLE "sites" (
    "id" SERIAL NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT 'default',
    "name" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "wpUrl" TEXT NOT NULL,
    "wcKey" TEXT NOT NULL DEFAULT '',
    "wcSecret" TEXT NOT NULL DEFAULT '',
    "wpUser" TEXT NOT NULL DEFAULT '',
    "wpAppPassword" TEXT NOT NULL DEFAULT '',
    "skuSource" TEXT NOT NULL DEFAULT 'code',
    "storeExcel" TEXT NOT NULL DEFAULT '',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "wcProductCount" INTEGER NOT NULL DEFAULT 0,
    "wcNoBarcode" INTEGER NOT NULL DEFAULT 0,
    "snappLat" TEXT NOT NULL DEFAULT '36.288779',
    "snappLong" TEXT NOT NULL DEFAULT '59.572792',
    "placeholderPath" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" SERIAL NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT 'default',
    "barcode" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "nameNormalized" TEXT NOT NULL DEFAULT '',
    "rawCategory" TEXT NOT NULL DEFAULT '',
    "subcategory" TEXT NOT NULL DEFAULT '',
    "rawBrand" TEXT NOT NULL DEFAULT '',
    "version" TEXT NOT NULL DEFAULT '',
    "sourceFile" TEXT NOT NULL DEFAULT '',
    "rawData" JSONB NOT NULL DEFAULT '{}',
    "isDuplicate" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT NOT NULL DEFAULT '',
    "snappCategory" TEXT NOT NULL DEFAULT '',
    "snappSubcategory" TEXT NOT NULL DEFAULT '',
    "snappEntity" TEXT NOT NULL DEFAULT '',
    "snappId" INTEGER NOT NULL DEFAULT 0,
    "snappConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "images" (
    "id" SERIAL NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT 'default',
    "filename" TEXT NOT NULL,
    "filepath" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL DEFAULT '',
    "folder" TEXT NOT NULL DEFAULT '',
    "version" TEXT NOT NULL DEFAULT '',
    "category" TEXT NOT NULL DEFAULT '',
    "fileSize" INTEGER NOT NULL DEFAULT 0,
    "width" INTEGER NOT NULL DEFAULT 0,
    "height" INTEGER NOT NULL DEFAULT 0,
    "sha256Hash" TEXT NOT NULL DEFAULT '',
    "perceptualHash" TEXT NOT NULL DEFAULT '',
    "extension" TEXT NOT NULL DEFAULT '',
    "barcode" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL DEFAULT 'local',
    "verified" BOOLEAN NOT NULL DEFAULT true,
    "imageVersion" INTEGER NOT NULL DEFAULT 1,
    "isDuplicate" BOOLEAN NOT NULL DEFAULT false,
    "duplicateOf" INTEGER,
    "optimizedPath" TEXT NOT NULL DEFAULT '',
    "webpPath" TEXT NOT NULL DEFAULT '',
    "thumbPath" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "matches" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER NOT NULL,
    "imageId" INTEGER NOT NULL,
    "method" TEXT NOT NULL DEFAULT '',
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "slot" INTEGER NOT NULL DEFAULT 1,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issues" (
    "id" SERIAL NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'WARNING',
    "category" TEXT NOT NULL DEFAULT '',
    "message" TEXT NOT NULL DEFAULT '',
    "barcode" TEXT NOT NULL DEFAULT '',
    "details" TEXT NOT NULL DEFAULT '',
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "store_products" (
    "id" SERIAL NOT NULL,
    "siteId" INTEGER NOT NULL,
    "sku" TEXT NOT NULL,
    "barcode" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "price" TEXT NOT NULL DEFAULT '',
    "wpProductId" INTEGER NOT NULL DEFAULT 0,
    "customImage" TEXT NOT NULL DEFAULT '',
    "livePrice" INTEGER NOT NULL DEFAULT 0,
    "livePriceAt" TIMESTAMP(3),
    "mahakCreated" TEXT NOT NULL DEFAULT '',
    "mahakModified" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "store_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_statuses" (
    "id" SERIAL NOT NULL,
    "siteId" INTEGER NOT NULL,
    "storeProductId" INTEGER NOT NULL,
    "imageId" INTEGER,
    "wpMediaId" INTEGER NOT NULL DEFAULT 0,
    "slot" INTEGER NOT NULL DEFAULT 1,
    "syncedVersion" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "lastSynced" TIMESTAMP(3),
    "errorMessage" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sync_statuses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sku_map" (
    "id" SERIAL NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT 'default',
    "sku" TEXT NOT NULL,
    "barcode" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "price" TEXT NOT NULL DEFAULT '',
    "hasImage" BOOLEAN NOT NULL DEFAULT false,
    "imageCount" INTEGER NOT NULL DEFAULT 0,
    "wpSynced" BOOLEAN NOT NULL DEFAULT false,
    "snappProductId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sku_map_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "snapp_products" (
    "id" SERIAL NOT NULL,
    "snappId" INTEGER NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "brandId" INTEGER NOT NULL DEFAULT 0,
    "brandTitle" TEXT NOT NULL DEFAULT '',
    "categoryId" INTEGER NOT NULL DEFAULT 0,
    "categoryTitle" TEXT NOT NULL DEFAULT '',
    "categorySlug" TEXT NOT NULL DEFAULT '',
    "subcategoryId" INTEGER NOT NULL DEFAULT 0,
    "subcategoryTitle" TEXT NOT NULL DEFAULT '',
    "subcategorySlug" TEXT NOT NULL DEFAULT '',
    "productEntity" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT NOT NULL DEFAULT '',
    "imageThumbUrl" TEXT NOT NULL DEFAULT '',
    "minPrice" INTEGER NOT NULL DEFAULT 0,
    "vendorCode" TEXT NOT NULL DEFAULT '',
    "rawJson" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "snapp_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "snapp_matches" (
    "id" SERIAL NOT NULL,
    "storeProductId" INTEGER NOT NULL,
    "snappProductId" INTEGER NOT NULL,
    "matchScore" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "matchMethod" TEXT NOT NULL DEFAULT 'manual',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "confirmedAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "snapp_matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "image_candidates" (
    "id" SERIAL NOT NULL,
    "barcode" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "sourceType" TEXT NOT NULL DEFAULT 'top3',
    "url" TEXT NOT NULL DEFAULT '',
    "filepath" TEXT NOT NULL DEFAULT '',
    "storageKey" TEXT NOT NULL DEFAULT '',
    "width" INTEGER NOT NULL DEFAULT 0,
    "height" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "selectable" BOOLEAN NOT NULL DEFAULT true,
    "approvedAt" TIMESTAMP(3),
    "snappMatchId" INTEGER NOT NULL DEFAULT 0,
    "imageId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "image_candidates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operation_logs" (
    "id" SERIAL NOT NULL,
    "siteId" INTEGER NOT NULL DEFAULT 0,
    "action" TEXT NOT NULL,
    "target" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT '',
    "details" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "operation_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "processing_state" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "processing_state_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "wp_sync_log" (
    "id" SERIAL NOT NULL,
    "barcode" TEXT NOT NULL DEFAULT '',
    "wpProductId" INTEGER NOT NULL DEFAULT 0,
    "wpImageId" INTEGER NOT NULL DEFAULT 0,
    "action" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT '',
    "details" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wp_sync_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scraper_sessions" (
    "id" SERIAL NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT 'default',
    "domain" TEXT NOT NULL,
    "cookiesEnc" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'active',
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scraper_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "taxonomy_terms_tenantId_kind_idx" ON "taxonomy_terms"("tenantId", "kind");

-- CreateIndex
CREATE INDEX "taxonomy_terms_kind_parentId_idx" ON "taxonomy_terms"("kind", "parentId");

-- CreateIndex
CREATE UNIQUE INDEX "taxonomy_maps_siteId_kind_taxonomyTermId_key" ON "taxonomy_maps"("siteId", "kind", "taxonomyTermId");

-- CreateIndex
CREATE UNIQUE INDEX "sites_name_key" ON "sites"("name");

-- CreateIndex
CREATE INDEX "sites_tenantId_idx" ON "sites"("tenantId");

-- CreateIndex
CREATE INDEX "products_tenantId_idx" ON "products"("tenantId");

-- CreateIndex
CREATE INDEX "products_barcode_idx" ON "products"("barcode");

-- CreateIndex
CREATE UNIQUE INDEX "products_barcode_tenantId_key" ON "products"("barcode", "tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "images_filepath_key" ON "images"("filepath");

-- CreateIndex
CREATE INDEX "images_tenantId_idx" ON "images"("tenantId");

-- CreateIndex
CREATE INDEX "images_barcode_idx" ON "images"("barcode");

-- CreateIndex
CREATE UNIQUE INDEX "matches_productId_imageId_key" ON "matches"("productId", "imageId");

-- CreateIndex
CREATE INDEX "issues_barcode_idx" ON "issues"("barcode");

-- CreateIndex
CREATE INDEX "store_products_barcode_idx" ON "store_products"("barcode");

-- CreateIndex
CREATE UNIQUE INDEX "store_products_siteId_sku_key" ON "store_products"("siteId", "sku");

-- CreateIndex
CREATE UNIQUE INDEX "sync_statuses_siteId_storeProductId_slot_key" ON "sync_statuses"("siteId", "storeProductId", "slot");

-- CreateIndex
CREATE INDEX "sku_map_tenantId_idx" ON "sku_map"("tenantId");

-- CreateIndex
CREATE INDEX "sku_map_barcode_idx" ON "sku_map"("barcode");

-- CreateIndex
CREATE UNIQUE INDEX "snapp_products_snappId_key" ON "snapp_products"("snappId");

-- CreateIndex
CREATE UNIQUE INDEX "snapp_matches_storeProductId_key" ON "snapp_matches"("storeProductId");

-- CreateIndex
CREATE INDEX "image_candidates_barcode_idx" ON "image_candidates"("barcode");

-- CreateIndex
CREATE UNIQUE INDEX "scraper_sessions_domain_tenantId_key" ON "scraper_sessions"("domain", "tenantId");

-- AddForeignKey
ALTER TABLE "taxonomy_terms" ADD CONSTRAINT "taxonomy_terms_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "taxonomy_terms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "taxonomy_maps" ADD CONSTRAINT "taxonomy_maps_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "sites"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "taxonomy_maps" ADD CONSTRAINT "taxonomy_maps_taxonomyTermId_fkey" FOREIGN KEY ("taxonomyTermId") REFERENCES "taxonomy_terms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_terms" ADD CONSTRAINT "product_terms_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_terms" ADD CONSTRAINT "product_terms_taxonomyTermId_fkey" FOREIGN KEY ("taxonomyTermId") REFERENCES "taxonomy_terms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "images"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_products" ADD CONSTRAINT "store_products_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "sites"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_statuses" ADD CONSTRAINT "sync_statuses_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "sites"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_statuses" ADD CONSTRAINT "sync_statuses_storeProductId_fkey" FOREIGN KEY ("storeProductId") REFERENCES "store_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_statuses" ADD CONSTRAINT "sync_statuses_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snapp_matches" ADD CONSTRAINT "snapp_matches_storeProductId_fkey" FOREIGN KEY ("storeProductId") REFERENCES "store_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snapp_matches" ADD CONSTRAINT "snapp_matches_snappProductId_fkey" FOREIGN KEY ("snappProductId") REFERENCES "snapp_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "image_candidates" ADD CONSTRAINT "image_candidates_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "images"("id") ON DELETE SET NULL ON UPDATE CASCADE;

