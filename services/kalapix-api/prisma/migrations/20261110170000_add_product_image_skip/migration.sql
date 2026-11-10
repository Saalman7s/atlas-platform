-- KPX-M12: operator «پیدا نشد» on /missing-images
ALTER TABLE "products" ADD COLUMN "imageSkippedAt" TIMESTAMP(3),
ADD COLUMN "imageSkipCount" INTEGER NOT NULL DEFAULT 0;
