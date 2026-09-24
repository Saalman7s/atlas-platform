-- Fix TaxonomyMap's unique constraint: Python's category_map used
-- UNIQUE(site_id, wc_category_id), allowing multiple old WC categories to
-- merge onto one taxonomy node (documented fan-in, e.g. "لبنیات و بستنی" +
-- "صبحانه" -> breakfast-and-dairy-products). The initial port's constraint
-- was UNIQUE(siteId, kind, taxonomyTermId), which rejects that legitimate
-- fan-in as a duplicate.
DROP INDEX IF EXISTS "taxonomy_maps_siteId_kind_taxonomyTermId_key";
CREATE UNIQUE INDEX IF NOT EXISTS "taxonomy_maps_siteId_kind_wcTermId_key" ON "taxonomy_maps"("siteId", "kind", "wcTermId");
