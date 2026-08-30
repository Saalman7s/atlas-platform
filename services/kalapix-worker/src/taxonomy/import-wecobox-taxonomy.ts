import { prisma } from '../prisma';
import { decodeLinkPath, originalUrlPath, CUSTOM_TOP_LEVEL } from './categorization-core';
import { cleanCategoryName } from './clean-category-name';

const UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0';
const WECOBOX_SITEMAP = 'https://wecobox.com/product_cat-sitemap.xml';
const WECOBOX_CAT_BASE = 'https://wecobox.com/product-category/';
const TITLE_FETCH_CONCURRENCY = 8;
const TITLE_FETCH_RETRIES = 3;

/** Reads wecobox's category sitemap and returns every category's full_path. Port of `fetch_wecobox_category_paths`. */
export async function fetchWecoboxCategoryPaths(): Promise<string[]> {
  const resp = await fetch(WECOBOX_SITEMAP, { headers: { 'User-Agent': UA } });
  if (!resp.ok) throw new Error(`wecobox sitemap fetch failed: HTTP ${resp.status}`);
  const xml = await resp.text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);

  const paths = new Set<string>();
  for (const u of urls) {
    const p = decodeLinkPath(u, true);
    if (p && p !== 'uncategorized') paths.add(p);
  }
  return [...paths].sort();
}

async function fetchTitle(url: string): Promise<string> {
  for (let attempt = 0; attempt < TITLE_FETCH_RETRIES; attempt++) {
    try {
      const resp = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10_000) });
      const html = await resp.text();
      const m = html.match(/<title>([^<]+)<\/title>/);
      return m ? m[1]!.split('|')[0]!.trim() : '';
    } catch {
      if (attempt < TITLE_FETCH_RETRIES - 1) await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  return '';
}

async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    for (;;) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await fn(items[i]!);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/**
 * Upserts a kind='category' taxonomy_term by its `fullPath` — plain
 * find-then-create/update rather than a Prisma compound-unique upsert,
 * because `taxonomy_terms` has no DB-level uniqueness on (kind, fullPath):
 * the 500 already-migrated kind='brand' rows all share fullPath='' (brands
 * never used that column), so a hard unique constraint there would break
 * on that existing data. This function is the only writer of kind=
 * 'category' rows by path, so a manual lookup is sufficient here.
 */
async function upsertCategoryTermByPath(
  fullPath: string,
  data: { parentId: number | null; nameFa: string; rawTitle: string; slug: string; level: number; source: string; sourceUrl?: string },
): Promise<{ id: number }> {
  const existing = await prisma.taxonomyTerm.findFirst({ where: { kind: 'category', fullPath }, select: { id: true } });
  if (existing) {
    await prisma.taxonomyTerm.update({ where: { id: existing.id }, data });
    return existing;
  }
  return prisma.taxonomyTerm.create({ data: { kind: 'category', fullPath, ...data }, select: { id: true } });
}

export type ImportWecoboxTaxonomyResult = { wecoboxNodes: number; customNodes: number };

/**
 * Full import of wecobox's category tree into `taxonomy_terms` (kind=
 * 'category'), plus 3 custom top-level categories wecobox doesn't have.
 * Port of `category_tree.py`'s `import_wecobox_taxonomy`. Read-only
 * against wecobox.com (a third-party site, not a customer's store); the
 * only writes are to our own `taxonomy_terms` table — same risk class as
 * the other fetchers (iranian.ts/snapp.ts), not gated like the WC-writing
 * functions in wc-taxonomy-sync.ts.
 *
 * Real category_tree data was already migrated once from Python's own
 * run (see ROADMAP.md) — this is for re-running when wecobox adds new
 * subcategories (e.g. the missing `beverages/teas/*` leaves found live).
 */
export async function importWecoboxTaxonomy(): Promise<ImportWecoboxTaxonomyResult> {
  const paths = await fetchWecoboxCategoryPaths();

  // Every unique node path, including intermediate parents that only ever
  // appear as a prefix of a deeper leaf path.
  const allNodePaths = new Set<string>();
  for (const p of paths) {
    const segments = p.split('/');
    for (let i = 1; i <= segments.length; i++) allNodePaths.add(segments.slice(0, i).join('/'));
  }
  const sortedPaths = [...allNodePaths].sort((a, b) => a.split('/').length - b.split('/').length);

  const titles = new Map<string, string>();
  await mapWithConcurrency(sortedPaths, TITLE_FETCH_CONCURRENCY, async (p) => {
    const title = await fetchTitle(`${WECOBOX_CAT_BASE}${originalUrlPath(p)}/`);
    titles.set(p, title || p.split('/').pop()!.replace(/-/g, ' '));
  });

  const idByPath = new Map<string, number>();
  let count = 0;
  for (const p of sortedPaths) {
    const segments = p.split('/');
    const slug = segments[segments.length - 1]!;
    const level = segments.length;
    const parentPath = segments.slice(0, -1).join('/');
    const parentId = idByPath.get(parentPath) ?? null;
    const rawTitle = titles.get(p) ?? slug;

    const node = await upsertCategoryTermByPath(p, {
      parentId,
      nameFa: cleanCategoryName(rawTitle),
      rawTitle,
      slug,
      level,
      source: 'wecobox',
      sourceUrl: `${WECOBOX_CAT_BASE}${originalUrlPath(p)}/`,
    });
    idByPath.set(p, node.id);
    count++;
  }

  let customCount = 0;
  for (const c of CUSTOM_TOP_LEVEL) {
    await upsertCategoryTermByPath(c.slug, { parentId: null, nameFa: c.nameFa, rawTitle: c.nameFa, slug: c.slug, level: 1, source: 'custom' });
    customCount++;
  }

  return { wecoboxNodes: count, customNodes: customCount };
}
