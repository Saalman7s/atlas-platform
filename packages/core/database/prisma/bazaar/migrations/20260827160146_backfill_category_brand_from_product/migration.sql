-- Backfill: تبدیل Product.categoryName/brandName متنی فاز ۰ به ردیف‌های واقعی
-- Category/Brand در بستر هر سازمان، و اتصال Product.categoryId/brandId.
-- خودِ Product.categoryName/brandName حذف نمی‌شوند (منبع backfill می‌مانند).
-- Idempotent: هر دو DO block فقط برای (organizationId, name) که هنوز
-- ردیف متناظر ندارد insert می‌کنند؛ UPDATE ها هم فقط ردیف‌های categoryId/
-- brandId هنوز NULL را پر می‌کنند — اجرای دوباره بی‌اثر است.

DO $$
DECLARE
    r RECORD;
    base_slug TEXT;
    candidate_slug TEXT;
    suffix INT;
BEGIN
    -- Category از Product.categoryName
    FOR r IN
        SELECT DISTINCT "organizationId", "categoryName" AS name
        FROM "Product"
        WHERE "categoryName" IS NOT NULL AND trim("categoryName") <> ''
    LOOP
        IF NOT EXISTS (
            SELECT 1 FROM "Category"
            WHERE "organizationId" = r."organizationId" AND "name" = r.name
        ) THEN
            base_slug := trim(both '-' from regexp_replace(
                lower(regexp_replace(regexp_replace(trim(r.name), '\s+', '-', 'g'), '[/\\%#?&"''<>]+', '', 'g')),
                '-+', '-', 'g'
            ));
            IF base_slug = '' THEN
                base_slug := 'category';
            END IF;

            candidate_slug := base_slug;
            suffix := 1;
            WHILE EXISTS (
                SELECT 1 FROM "Category"
                WHERE "organizationId" = r."organizationId" AND "slug" = candidate_slug
            ) LOOP
                suffix := suffix + 1;
                candidate_slug := base_slug || '-' || suffix;
            END LOOP;

            INSERT INTO "Category" ("id", "organizationId", "name", "slug", "createdAt", "updatedAt")
            VALUES (gen_random_uuid()::text, r."organizationId", r.name, candidate_slug, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
        END IF;
    END LOOP;

    -- Brand از Product.brandName
    FOR r IN
        SELECT DISTINCT "organizationId", "brandName" AS name
        FROM "Product"
        WHERE "brandName" IS NOT NULL AND trim("brandName") <> ''
    LOOP
        IF NOT EXISTS (
            SELECT 1 FROM "Brand"
            WHERE "organizationId" = r."organizationId" AND "name" = r.name
        ) THEN
            base_slug := trim(both '-' from regexp_replace(
                lower(regexp_replace(regexp_replace(trim(r.name), '\s+', '-', 'g'), '[/\\%#?&"''<>]+', '', 'g')),
                '-+', '-', 'g'
            ));
            IF base_slug = '' THEN
                base_slug := 'brand';
            END IF;

            candidate_slug := base_slug;
            suffix := 1;
            WHILE EXISTS (
                SELECT 1 FROM "Brand"
                WHERE "organizationId" = r."organizationId" AND "slug" = candidate_slug
            ) LOOP
                suffix := suffix + 1;
                candidate_slug := base_slug || '-' || suffix;
            END LOOP;

            INSERT INTO "Brand" ("id", "organizationId", "name", "slug", "createdAt", "updatedAt")
            VALUES (gen_random_uuid()::text, r."organizationId", r.name, candidate_slug, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
        END IF;
    END LOOP;
END $$;

-- وصل کردن Product.categoryId به ردیف Category متناظر
UPDATE "Product" p
SET "categoryId" = c."id"
FROM "Category" c
WHERE p."categoryId" IS NULL
  AND p."categoryName" IS NOT NULL
  AND c."organizationId" = p."organizationId"
  AND c."name" = p."categoryName";

-- وصل کردن Product.brandId به ردیف Brand متناظر
UPDATE "Product" p
SET "brandId" = b."id"
FROM "Brand" b
WHERE p."brandId" IS NULL
  AND p."brandName" IS NOT NULL
  AND b."organizationId" = p."organizationId"
  AND b."name" = p."brandName";
