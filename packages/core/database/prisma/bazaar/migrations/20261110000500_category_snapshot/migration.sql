-- فاز ۲۷ کارت ۲۸ (docs/bazaar/tasks/phase-27/cards/28.md): اسنپ‌شات گروه کالا در
-- لحظهٔ فروش/خرید روی سه قلم سند — ۰۴'s پاسخ Q40 و Q40-ب (آخرین دو ردیف جدول پایان
-- docs/bazaar/features/base-data.md). استثنای صریح کارت ۰۵ («موج ۱ تمام شد، هیچ
-- کارت بعدی migration اضافه نمی‌کند») همین یک migration است و فقط همین.
--
-- بدون این ستون‌ها، جابه‌جایی بعدیِ کالا بین گروه‌ها یا ادغام/تغییر گروهِ خودِ کالا
-- «فروش به تفکیک گروه» را برای فاکتورهای گذشته هم بی‌صدا عوض می‌کرد — دقیقاً همان
-- کلاس خطایی که productName/discountAmount/discountLabel/supplierId روی InvoiceItem
-- (پیوست ۱ بند ۱-۲، فاز ۴ بند ۴) برای نام/تخفیف/تأمین‌کننده حل کرده‌اند.

-- ============================================================================
-- ۱) ستون‌ها — nullable (نه NOT NULL در این کارت؛ کارت ۲۹ مسیرهای نوشتن را عوض
--    می‌کند، تا آن زمان INSERTهای فعلی بدون این ستون می‌نویسند و NOT NULL این‌جا هر
--    فروش/خرید امروز را خراب می‌کند). بدون categoryNameAtSale: Q40=ج تضمین می‌کند
--    ردیف Category همیشه می‌ماند (غیرفعال، هرگز حذف)، پس نام همیشه زنده خوانده می‌شود.
-- ============================================================================
ALTER TABLE "InvoiceItem" ADD COLUMN IF NOT EXISTS "categoryIdAtSale" TEXT;
ALTER TABLE "PurchaseInvoiceItem" ADD COLUMN IF NOT EXISTS "categoryIdAtPurchase" TEXT;
ALTER TABLE "SalesReturnItem" ADD COLUMN IF NOT EXISTS "categoryIdAtSale" TEXT;

-- ============================================================================
-- ۲) 🔴 ON DELETE RESTRICT روی هر سه — این‌جاست که Q40=ج's «حذف فیزیکی گروه با
--    سابقهٔ فروش ناممکن» از یک چک سطح‌اپ به یک قید دیتابیسی تبدیل می‌شود
--    (docs/core/DATABASE_MIGRATIONS.md §قراردادهای FK: RESTRICT باید توجیه مکتوب
--    داشته باشد — همین است). الگوی DO $$ از 20261110000000_category_tree خطوط ۴۴–۶۵.
-- ============================================================================
DO $$ BEGIN
  ALTER TABLE "InvoiceItem" ADD CONSTRAINT "InvoiceItem_categoryIdAtSale_fkey"
    FOREIGN KEY ("categoryIdAtSale") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "PurchaseInvoiceItem" ADD CONSTRAINT "PurchaseInvoiceItem_categoryIdAtPurchase_fkey"
    FOREIGN KEY ("categoryIdAtPurchase") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "SalesReturnItem" ADD CONSTRAINT "SalesReturnItem_categoryIdAtSale_fkey"
    FOREIGN KEY ("categoryIdAtSale") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS "InvoiceItem_categoryIdAtSale_idx" ON "InvoiceItem"("categoryIdAtSale");
CREATE INDEX IF NOT EXISTS "PurchaseInvoiceItem_categoryIdAtPurchase_idx" ON "PurchaseInvoiceItem"("categoryIdAtPurchase");
CREATE INDEX IF NOT EXISTS "SalesReturnItem_categoryIdAtSale_idx" ON "SalesReturnItem"("categoryIdAtSale");

-- ============================================================================
-- ۳) بک‌فیل — ترتیب تصادفی نیست: InvoiceItem/PurchaseInvoiceItem اول از گروه
--    *فعلیِ* کالا (Product.categoryId، Q40-ب ۱الف)، سپس SalesReturnItem از همان
--    ستونی که ردیف اول روی InvoiceItem والدش نوشت (Q40-ب ۲الف «همیشه برابر اسنپ‌شات
--    قلم فروش اصلی، هرگز بازمحاسبه از گروه امروز»). Product.categoryId NOT NULL است
--    و SalesReturnItem.invoiceItemId یک FK اجباری — هر سه UPDATE به **همهٔ** ردیف‌ها
--    می‌رسند، هیچ ردیفی NULL نمی‌ماند (acceptance این را ثابت می‌کند).
-- ============================================================================
UPDATE "InvoiceItem" x
SET "categoryIdAtSale" = p."categoryId"
FROM "Product" p
WHERE p."id" = x."productId" AND x."categoryIdAtSale" IS NULL;

UPDATE "PurchaseInvoiceItem" x
SET "categoryIdAtPurchase" = p."categoryId"
FROM "Product" p
WHERE p."id" = x."productId" AND x."categoryIdAtPurchase" IS NULL;

UPDATE "SalesReturnItem" x
SET "categoryIdAtSale" = ii."categoryIdAtSale"
FROM "InvoiceItem" ii
WHERE ii."id" = x."invoiceItemId" AND x."categoryIdAtSale" IS NULL;
