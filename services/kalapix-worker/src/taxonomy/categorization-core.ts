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

/** https://site/product-category/a/b/ -> "a/b". Port of `_decode_link_path`
 * (also doubles as `_decode_slug_path`, used for wecobox sitemap URLs —
 * both strip the same `/product-category/` base and apply the same
 * per-segment overrides, just with a different literal base string). */
export function decodeLinkPath(link: string, applyWecoboxOverrides = false): string {
  const path = decodeURIComponent(link.split('/product-category/').pop()?.replace(/\/+$/, '') ?? '');
  if (!applyWecoboxOverrides) return path;
  return path
    .split('/')
    .map((seg) => SLUG_OVERRIDES[seg] ?? seg)
    .join('/');
}

const REVERSE_SLUG_OVERRIDES: Record<string, string> = Object.fromEntries(
  Object.entries(SLUG_OVERRIDES).map(([k, v]) => [v, k]),
);

/** Reverses SLUG_OVERRIDES — builds the real wecobox URL path for an
 * (overridden) internal full_path. Port of `_original_url_path`. */
export function originalUrlPath(path: string): string {
  return path
    .split('/')
    .map((seg) => REVERSE_SLUG_OVERRIDES[seg] ?? seg)
    .join('/');
}

// Categories wecobox doesn't have but our supermarkets need — port of
// category_tree.py's CUSTOM_TOP_LEVEL.
export const CUSTOM_TOP_LEVEL: { slug: string; nameFa: string }[] = [
  { slug: 'baby-and-infant', nameFa: 'کودک و نوزاد' },
  { slug: 'tobacco', nameFa: 'دخانیات' },
  { slug: 'fashion-and-clothing', nameFa: 'مد و پوشاک' },
];

// Port of category_tree.py's OXYGEN_CATEGORY_MAP — maps oxygen market's
// pre-existing WC category names to internal taxonomy full_paths. Oxygen-
// specific (not a general per-site default), same as Python; kept as the
// default `map_site_categories` falls back to, matching Python exactly.
export const OXYGEN_CATEGORY_MAP: Record<string, string> = {
  'لبنیات و بستنی': 'breakfast-and-dairy-products',
  'خواربار و نان': 'basic-goods-and-groceries',
  'کودک و نوزاد': 'baby-and-infant',
  'چاشنی و افزودنی': 'seasoning-and-additive',
  'خشکبار، دسر و شیرینی': 'snacks',
  'میوه و سبزیجات': 'fruits-and-vegetables',
  'روشنایی و الکتریکی': 'household-appliances',
  'تنقلات': 'snacks',
  'دخانیات': 'tobacco',
  'کنسرو، غذای آماده و منجمد': 'canned-and-frozen-ready-meals',
  'دستمال و شوینده': 'detergent-and-hygiene',
  'نوشیدنی': 'beverages',
  'آرایشی و بهداشتی': 'cosmetics',
  'صبحانه': 'breakfast-and-dairy-products',
  'پروتیین و تخم مرغ': 'protein-material',
  'خانه و سبک زندگی': 'daily-needs',
  'مد و پوشاک': 'fashion-and-clothing',
};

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
