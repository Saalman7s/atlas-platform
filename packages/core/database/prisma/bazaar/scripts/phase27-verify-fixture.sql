-- فاز ۲۷ — فیکسچر مشترک بررسی (docs/bazaar/tasks/phase-27/cards/01.md «Do»، بند ۵).
-- plain SQL، با psql -f اجراشدنی، idempotent روی slug — اجرای دوباره روی همان
-- پایگاه‌داده ردیف تکراری نمی‌سازد. هر کارت بعدی فاز ۲۷ همین فیکسچر را برای
-- acceptance بار می‌کند؛ هیچ کارت دیگری این فایل را بازنویسی نمی‌کند.
--
-- درخت:
--   لوازم‌التحریر (عمق ۰، تخفیف ۲۰٪)
--     └─ نوشت‌افزار (عمق ۱، تخفیف ۰٪ — تلهٔ کارت ۰۱: صفرِ صریح، نه ارث‌بر)
--         └─ خودکار (عمق ۲، هم کالا دارد هم زیرگروه — وضعیت کارت ۰۲)
--             ├─ کالا × ۳ (سه واحد متمایز، موجودی غیرصفر)
--             └─ خودکار آبی (عمق ۳، برگ)

DO $$
DECLARE
  v_org_id   TEXT;
  v_root_id  TEXT;  -- عمق ۰ — لوازم‌التحریر
  v_l1_id    TEXT;  -- عمق ۱ — نوشت‌افزار
  v_l2_id    TEXT;  -- عمق ۲ — خودکار (هم کالا هم زیرگروه)
  v_l3_id    TEXT;  -- عمق ۳ — خودکار آبی (برگ)
  v_root_path TEXT;
  v_l1_path   TEXT;
  v_l2_path   TEXT;
BEGIN
  -- ۱) سازمان
  INSERT INTO "Organization" ("id", "name", "slug", "createdAt", "updatedAt")
  VALUES (gen_random_uuid()::text, 'فروشگاه نمونهٔ فاز ۲۷', 'p27-verify', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  ON CONFLICT ("slug") DO NOTHING;

  SELECT "id" INTO v_org_id FROM "Organization" WHERE "slug" = 'p27-verify';

  -- ۲) عمق ۰ — لوازم‌التحریر، تخفیف ۲۰٪
  v_root_id := gen_random_uuid()::text;
  INSERT INTO "Category" ("id", "organizationId", "name", "slug", "parentId", "path", "depth", "discountPercent", "skuPrefix", "numericCode", "createdAt", "updatedAt")
  VALUES (v_root_id, v_org_id, 'لوازم‌التحریر', 'p27-cat-root', NULL, '/' || v_root_id || '/', 0, 20, 'تحریر', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  ON CONFLICT ("organizationId", "slug") DO NOTHING;

  SELECT "id", "path" INTO v_root_id, v_root_path FROM "Category" WHERE "organizationId" = v_org_id AND "slug" = 'p27-cat-root';

  -- ۳) عمق ۱ — نوشت‌افزار، تخفیف ۰٪ صریح (نه ارث‌بر) — تلهٔ بند ۲ کارت ۰۱
  v_l1_id := gen_random_uuid()::text;
  INSERT INTO "Category" ("id", "organizationId", "name", "slug", "parentId", "path", "depth", "discountPercent", "createdAt", "updatedAt")
  VALUES (v_l1_id, v_org_id, 'لوازم‌التحریر — نوشت‌افزار', 'p27-cat-l1', v_root_id, v_root_path || v_l1_id || '/', 1, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  ON CONFLICT ("organizationId", "slug") DO NOTHING;

  SELECT "id", "path" INTO v_l1_id, v_l1_path FROM "Category" WHERE "organizationId" = v_org_id AND "slug" = 'p27-cat-l1';

  -- ۴) عمق ۲ — خودکار: هم کالا نگه می‌دارد هم زیرگروه دارد (وضعیت کارت ۰۲)
  v_l2_id := gen_random_uuid()::text;
  INSERT INTO "Category" ("id", "organizationId", "name", "slug", "parentId", "path", "depth", "createdAt", "updatedAt")
  VALUES (v_l2_id, v_org_id, 'لوازم‌التحریر — نوشت‌افزار — خودکار', 'p27-cat-l2', v_l1_id, v_l1_path || v_l2_id || '/', 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  ON CONFLICT ("organizationId", "slug") DO NOTHING;

  SELECT "id", "path" INTO v_l2_id, v_l2_path FROM "Category" WHERE "organizationId" = v_org_id AND "slug" = 'p27-cat-l2';

  -- ۵) عمق ۳ — خودکار آبی: برگ، بدون کالا
  v_l3_id := gen_random_uuid()::text;
  INSERT INTO "Category" ("id", "organizationId", "name", "slug", "parentId", "path", "depth", "createdAt", "updatedAt")
  VALUES (v_l3_id, v_org_id, 'لوازم‌التحریر — نوشت‌افزار — خودکار — آبی', 'p27-cat-l3', v_l2_id, v_l2_path || v_l3_id || '/', 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  ON CONFLICT ("organizationId", "slug") DO NOTHING;

  SELECT "id" INTO v_l3_id FROM "Category" WHERE "organizationId" = v_org_id AND "slug" = 'p27-cat-l3';

  -- ۶) ≥۳ کالا زیر گروه «خودکار» (v_l2_id) — سه واحد آزاد متمایز، موجودی غیرصفر
  INSERT INTO "Product" ("id", "organizationId", "name", "nameNormalized", "sku", "unit", "stockQty", "trackInventory", "categoryId", "skuSeq", "createdAt", "updatedAt")
  VALUES
    (gen_random_uuid()::text, v_org_id, 'خودکار آبی بیک', 'خودکار آبی بیک', 'P27-SKU-1', 'عدد', 120, true, v_l2_id, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, v_org_id, 'خودکار قرمز بیک', 'خودکار قرمز بیک', 'P27-SKU-2', 'بسته', 45, true, v_l2_id, 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, v_org_id, 'خودکار مشکی بیک', 'خودکار مشکی بیک', 'P27-SKU-3', 'کارتن', 8, true, v_l2_id, 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  ON CONFLICT ("organizationId", "sku") DO NOTHING;
END $$;
