/**
 * Pure helpers ported from kalapix/product_categorizer.py +
 * kalapix/source_sites.py — no I/O, no Prisma. See categorization.ts for
 * the impure orchestration that calls these.
 */

// Port of category_tree.py's SLUG_OVERRIDES — a couple of wecobox categories
// have Persian (not English) slugs; translated for a consistent taxonomy.
export const SLUG_OVERRIDES: Record<string, string> = {
  'لوازم-خانگی': 'household-appliances',
};

/** https://site/product-category/a/b/ -> "a/b". Port of `_decode_link_path`. */
export function decodeLinkPath(link: string, applyWecoboxOverrides = false): string {
  const path = decodeURIComponent(link.split('/product-category/').pop()?.replace(/\/+$/, '') ?? '');
  if (!applyWecoboxOverrides) return path;
  return path
    .split('/')
    .map((seg) => SLUG_OVERRIDES[seg] ?? seg)
    .join('/');
}

// Port of source_sites.py's PARDISMARKETS_CATEGORY_MAP — maps the first
// slug segment of a pardismarkets category link to our internal taxonomy
// full_path. "—" entries in the Python comments (seasonal/promotional/too
// generic) are simply omitted here, same as Python.
export const PARDISMARKETS_CATEGORY_MAP: Record<string, string> = {
  'غذاهای-منجمد': 'canned-and-frozen-ready-meals',
  'صبحانه-و-لبنیات': 'breakfast-and-dairy-products',
  'بیسکویت-و-اسنک': 'snacks/biscuit',
  'گوشت-و-غذای-دریایی': 'protein-material',
  'نان-و-نانوایی': 'basic-goods-and-groceries/breads',
  'مواد-غذایی': 'basic-goods-and-groceries',
  'نوشیدنی-ها': 'beverages',
  'میوه-ها-و-سبزیجات': 'fruits-and-vegetables',
  'کنسرویجات': 'canned-and-frozen-ready-meals',
  'عرقیات': 'beverages',
  'شور-و-ترشیجات': 'seasoning-and-additive',
  'قند-و-نبات': 'snacks/chocolate-candy',
  'کیک-و-شیرینی': 'snacks/cake',
  'تنقلات': 'snacks',
  'تنقلات-فوتبالی': 'snacks',
  'ادویه-جات': 'seasoning-and-additive/spices',
  'شامپو': 'cosmetics/hair-care/hair-shampoo',
  'آرایشی-و-بهداشتی': 'cosmetics',
  'جزیره-پروتئینی': 'protein-material',
  'شوینده': 'detergent-and-hygiene',
  'حبوبات': 'basic-goods-and-groceries',
  'خانه-و-سبک-زندگی': 'daily-needs',
  'آجیل': 'snacks/nuts',
  'یکبار-مصرف': 'detergent-and-hygiene/cellulose-products',
  'کودک-و-نوزاد': 'baby-and-infant',
  'روشنایی-و-الکتریکی': 'household-appliances',
  'برنج-و-حبوبات': 'basic-goods-and-groceries/rice',
  'نوشیدنی-خنک': 'beverages',
  'نوشیدنی-گرم': 'beverages',
};

export type SourceSiteConfig = {
  name: string;
  domain: string;
  categoryMap: Record<string, string> | null;
  lowCoverage?: boolean;
};

// Port of source_sites.py's SOURCE_SITES — priority order matters
// (resolveBarcodeCategory in categorization.ts stops at the first source
// with a mappable category). `rojashop`/`hanbana`/`martestan`/`sabad`/
// `shahremanmarket` from iranian.ts's fetch-image registry are NOT
// included here — Python never built category maps for them either
// (rojashop is a non-WooCommerce cosmetics-only platform; the php_custom
// sites have no Store API to read `categories` from at all).
export const SOURCE_SITES: SourceSiteConfig[] = [
  { name: 'wecobox', domain: 'wecobox.com', categoryMap: null },
  { name: 'pardismarkets', domain: 'pardismarkets.ir', categoryMap: PARDISMARKETS_CATEGORY_MAP },
  { name: 'sababeh', domain: 'www.sababeh.ir', categoryMap: null, lowCoverage: true },
];

export type CategoryLookupResult = {
  categoryPath: string;
  rawCategory: string;
};

/**
 * Resolves a WC Store API product's `categories` array to our internal
 * taxonomy full_path, given a source's config. Port of the category-
 * selection half of `lookup_source`.
 */
export function resolveCategoryPath(
  site: SourceSiteConfig,
  categories: { name: string; link: string }[],
): CategoryLookupResult {
  if (!categories.length) return { categoryPath: '', rawCategory: '' };

  if (site.name === 'wecobox') {
    // Deepest category (most `/` in its link) is the most specific match.
    const best = categories.reduce((a, b) => ((b.link.match(/\//g)?.length ?? 0) > (a.link.match(/\//g)?.length ?? 0) ? b : a));
    return { categoryPath: decodeLinkPath(best.link, true), rawCategory: best.name };
  }

  const map = site.categoryMap ?? {};
  for (const c of categories) {
    const seg0 = decodeLinkPath(c.link).split('/')[0] ?? '';
    if (map[seg0]) return { categoryPath: map[seg0]!, rawCategory: c.name };
  }
  return { categoryPath: '', rawCategory: categories[0]?.name ?? '' };
}

// clean_category_name() was already ported in phase 6 — see
// ./clean-category-name.ts (kept there, not duplicated here).
