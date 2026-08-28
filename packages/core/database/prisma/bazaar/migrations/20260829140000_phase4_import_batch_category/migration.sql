-- فاز ۴ بند ۲: دسته‌بندی هم مثل تأمین‌کننده پیش از آپلود انتخاب می‌شود (Product.categoryId
-- اجباری شد، پس ImportBatch هم باید معلوم کند). Backfill دو batch موجود به «لوازم‌التحریر»
-- (تنها دستهٔ فعلی؛ همان استدلال migration قبلی برای Product.categoryId).

ALTER TABLE "ImportBatch" ADD COLUMN "categoryId" TEXT;

UPDATE "ImportBatch" ib
SET "categoryId" = c."id"
FROM "Category" c
WHERE ib."categoryId" IS NULL
  AND c."organizationId" = ib."organizationId"
  AND c."slug" = 'lavazem-tahrir';

ALTER TABLE "ImportBatch" ALTER COLUMN "categoryId" SET NOT NULL;
ALTER TABLE "ImportBatch" ADD CONSTRAINT "ImportBatch_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "ImportBatch_categoryId_idx" ON "ImportBatch"("categoryId");
