-- KPX-M14 tester seed: one site + 3 products visible on /missing-images (wpProductId>0)
--   + 1 product with wpProductId=0 that must NOT appear after card-40 fix.
INSERT INTO sites ("tenantId", name, domain, "wpUrl", "updatedAt")
VALUES ('default', 'o2-market', 'o2-market.ir', 'https://o2-market.ir', now())
ON CONFLICT (name) DO NOTHING;

INSERT INTO products ("tenantId", barcode, name, "nameNormalized", "updatedAt")
VALUES
  ('default', '6260000000011', 'kpx-tester product 1', 'kpx tester product 1', now()),
  ('default', '6260000000022', 'kpx-tester product 2', 'kpx tester product 2', now()),
  ('default', '6260000000033', 'kpx-tester product 3', 'kpx tester product 3', now()),
  ('default', '6260000000044', 'kpx-tester product 4 (no-wc)', 'kpx tester product 4 no wc', now())
ON CONFLICT ("barcode", "tenantId") DO NOTHING;

INSERT INTO store_products ("siteId", sku, barcode, name)
SELECT s.id, p.barcode, p.barcode, p.name
FROM sites s, products p
WHERE s.domain = 'o2-market.ir'
  AND p.barcode IN ('6260000000011','6260000000022','6260000000033','6260000000044')
ON CONFLICT ("siteId", sku) DO NOTHING;

-- KPX-M14: products 1-3 have a real WC product ID (>0); product 4 has none (0 = default).
-- This UPDATE is idempotent — running the seed again after card-40 is deployed keeps the
-- right state without deleting and re-inserting rows.
UPDATE store_products
SET "wpProductId" = CASE barcode
  WHEN '6260000000011' THEN 1001
  WHEN '6260000000022' THEN 1002
  WHEN '6260000000033' THEN 1003
  ELSE 0
END
WHERE barcode IN ('6260000000011','6260000000022','6260000000033','6260000000044')
  AND "siteId" = (SELECT id FROM sites WHERE domain = 'o2-market.ir');

INSERT INTO sync_statuses ("siteId", "storeProductId", status)
SELECT sp."siteId", sp.id, 'synced'
FROM store_products sp
JOIN sites s ON s.id = sp."siteId"
WHERE s.domain = 'o2-market.ir'
  AND sp.barcode IN ('6260000000011','6260000000022','6260000000033','6260000000044')
ON CONFLICT ("siteId", "storeProductId", slot) DO NOTHING;
