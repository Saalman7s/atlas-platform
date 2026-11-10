-- فاز ۲۷ کارت ۰۲ (docs/bazaar/tasks/phase-27/cards/02.md): مهاجرت یک‌باره‌ای که قاعدهٔ
-- «کالا فقط روی گروه برگ» (Q1=الف) را روی داده‌های موجود برقرار می‌کند. هر گروهی که
-- امروز هم کالا و هم زیرگروه دارد یک زیرگروه تازهٔ «<نام> — عمومی» می‌گیرد (Q21=ب) و
-- کالاهای آن گروه به زیرگروه تازه منتقل می‌شوند. هیچ SKU، بارکد، قیمت یا موجودی
-- تغییر نمی‌کند — فقط Product.categoryId. 🔴 کد برنامه این‌جا نوشته نشده (کارت ۲):
-- صفحهٔ تأیید زمان‌اجرا کار کارت‌های ۱۰/۱۱ است.
--
-- idempotent (DATABASE_MIGRATIONS.md §نکات مهم SQL ۱): شرط انتخاب گروه‌های واجد شرط
-- («حداقل یک زیرگروه AND حداقل یک کالای مستقیم») بعد از یک اجرای کامل صفر ردیف
-- برمی‌گرداند، چون کالاها از گروه پدر منتقل شده‌اند. برای برخورد slug (پدر از قبل
-- زیرگروهی با همین نام «—عمومی» ساخته — مثلاً اجرای دستی قبلی یا نام تصادفی مشابه)
-- حلقهٔ پایین عدد ۲، ۳، ... را امتحان می‌کند تا یکتا شود.
DO $$
DECLARE
  qualifying RECORD;
  new_id TEXT;
  base_slug TEXT;
  candidate_slug TEXT;
  suffix INT;
  new_name TEXT;
BEGIN
  FOR qualifying IN
    SELECT p."id" AS parent_id, p."organizationId" AS org_id, p."name" AS parent_name,
           p."slug" AS parent_slug, p."path" AS parent_path, p."depth" AS parent_depth
    FROM "Category" p
    WHERE EXISTS (SELECT 1 FROM "Category" c WHERE c."parentId" = p."id")
      AND EXISTS (SELECT 1 FROM "Product" pr WHERE pr."categoryId" = p."id")
  LOOP
    new_id := gen_random_uuid()::text;
    new_name := qualifying.parent_name || ' — عمومی';
    base_slug := qualifying.parent_slug || '-omoomi';
    candidate_slug := base_slug;
    suffix := 1;
    WHILE EXISTS (
      SELECT 1 FROM "Category" WHERE "organizationId" = qualifying.org_id AND "slug" = candidate_slug
    ) LOOP
      suffix := suffix + 1;
      candidate_slug := base_slug || '-' || suffix::text;
    END LOOP;

    -- فقط ستون‌های لازم صریح‌اند؛ هر ستون ارثی/اختیاری دیگر (skuPrefix، numericCode،
    -- discountPercent، taxRatePercent، isTaxExempt، minStockQty، چهار salesAccountId/
    -- cogsAccountId/inventoryAccountId/vatAccountId، description، pricingMarkupPercent و
    -- سه ستون pricing*) با NULL پیش‌فرض ستون پر می‌شود — یعنی زیرگروه تازه از پدرش
    -- ارث می‌برد (کارت ۰۱ §A2، کارت ۰۶). isActive صریح true (دستور کارت)؛
    -- localBarcodeSeq/isProducible با DEFAULT جدول (۰ و true) پر می‌شوند.
    INSERT INTO "Category" (
      "id", "organizationId", "name", "slug", "parentId",
      "isActive", "path", "depth", "createdAt", "updatedAt"
    ) VALUES (
      new_id, qualifying.org_id, new_name, candidate_slug, qualifying.parent_id,
      true, qualifying.parent_path || new_id || '/', qualifying.parent_depth + 1,
      CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
    );

    -- فقط کالاهایی که مستقیماً روی خود گروه پدر بودند منتقل می‌شوند — کالاهای
    -- زیرگروه‌های دیگر پدر دست‌نخورده می‌مانند (آن‌ها از قبل روی برگ‌اند).
    UPDATE "Product" SET "categoryId" = new_id, "updatedAt" = CURRENT_TIMESTAMP
      WHERE "categoryId" = qualifying.parent_id;

    -- پیش‌فرض سازمان/دسته‌ی پیش‌فرض import: اگر به همین گروه (که حالا دیگر برگ
    -- نیست) اشاره می‌کرد، به زیرگروه تازه منتقل می‌شود — وگرنه اولین quick-add/
    -- import بعد از این فاز روی یک گروه غیربرگ می‌نشیند و اعتبارسنجی کارت ۱۲ آن
    -- را رد می‌کند.
    UPDATE "Organization" SET "defaultCategoryId" = new_id, "updatedAt" = CURRENT_TIMESTAMP
      WHERE "defaultCategoryId" = qualifying.parent_id;

    UPDATE "ImportBatch" SET "categoryId" = new_id
      WHERE "categoryId" = qualifying.parent_id;
  END LOOP;
END $$;
