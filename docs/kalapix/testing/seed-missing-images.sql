-- KPX-M13 tester seed: one site + 3 products visible on /missing-images
INSERT INTO sites ("tenantId", name, domain, "wpUrl", "updatedAt")
VALUES ('default', 'o2-market', 'o2-market.ir', 'https://o2-market.ir', now())
ON CONFLICT (name) DO NOTHING;

INSERT INTO products ("tenantId", barcode, name, "nameNormalized", "updatedAt")
VALUES
  ('default', '6260000000011', 'kpx-tester product 1', 'kpx tester product 1', now()),
  ('default', '6260000000022', 'kpx-tester product 2', 'kpx tester product 2', now()),
  ('default', '6260000000033', 'kpx-tester product 3', 'kpx tester product 3', now())
ON CONFLICT ("barcode", "tenantId") DO NOTHING;

INSERT INTO store_products ("siteId", sku, barcode, name)
SELECT s.id, p.barcode, p.barcode, p.name
FROM sites s, products p
WHERE s.domain = 'o2-market.ir' AND p.barcode IN ('6260000000011','6260000000022','6260000000033')
ON CONFLICT ("siteId", sku) DO NOTHING;

INSERT INTO sync_statuses ("siteId", "storeProductId", status)
SELECT sp."siteId", sp.id, 'synced'
FROM store_products sp
JOIN sites s ON s.id = sp."siteId"
WHERE s.domain = 'o2-market.ir' AND sp.barcode IN ('6260000000011','6260000000022','6260000000033')
ON CONFLICT ("siteId", "storeProductId", slot) DO NOTHING;
