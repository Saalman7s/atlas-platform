import { WooCommerceClient } from '@atlas/woocommerce';
import { prisma } from '../prisma';
import { decryptSiteCredentials } from '../sync/site-credentials';
import { OXYGEN_CATEGORY_MAP } from './categorization-core';

/**
 * Builds `taxonomyTermId -> wcCategoryId` from a site's current
 * `taxonomy_maps` rows. Port of `_resolve_existing_wc_mapping` — when
 * several old wc_category_ids were merged onto one taxonomy node, the one
 * with the most products (`countByWcId`) is kept canonical; the rest are
 * left untouched (Python deliberately didn't merge/delete existing
 * product assignments — "پرریسک‌تره که فعلاً انجام نمی‌شود").
 */
async function resolveExistingWcMapping(
  siteId: number,
  countByWcId: Map<number, number> = new Map(),
): Promise<{ termToWc: Map<number, number>; notes: string[] }> {
  const existingMaps = await prisma.taxonomyMap.findMany({ where: { siteId, kind: 'category' } });

  const candidatesByTerm = new Map<number, number[]>();
  for (const m of existingMaps) {
    const list = candidatesByTerm.get(m.taxonomyTermId) ?? [];
    list.push(m.wcTermId);
    candidatesByTerm.set(m.taxonomyTermId, list);
  }

  const termToWc = new Map<number, number>();
  const notes: string[] = [];
  for (const [termId, wcIds] of candidatesByTerm) {
    if (wcIds.length === 1) {
      termToWc.set(termId, wcIds[0]!);
      continue;
    }
    const best = wcIds.reduce((a, b) => ((countByWcId.get(b) ?? 0) > (countByWcId.get(a) ?? 0) ? b : a));
    termToWc.set(termId, best);
    const others = wcIds.filter((id) => id !== best);
    notes.push(`نود ${termId}: ${best} (بیشترین محصول) انتخاب شد، ${others.join(', ')} دست‌نخورده باقی ماند`);
  }
  return { termToWc, notes };
}

export type PlanWcSyncResult = { totalNodes: number; alreadyMapped: number; toCreate: number };

/**
 * Read-only dry-run — how many categories `syncCategoryTreeToWc` would
 * create vs. reuse, without touching the real site. Port of `plan_wc_sync`.
 * No external calls at all (local DB only) — always safe to run.
 */
export async function planWcSync(siteId: number): Promise<PlanWcSyncResult> {
  const { termToWc } = await resolveExistingWcMapping(siteId);
  const totalNodes = await prisma.taxonomyTerm.count({ where: { kind: 'category' } });
  return { totalNodes, alreadyMapped: termToWc.size, toCreate: totalNodes - termToWc.size };
}

export type SyncCategoryTreeToWcResult = { created: number; reused: number; failed: number; notes: string[] };

/**
 * Creates every taxonomy category node not yet mapped to this site as a
 * real WooCommerce product category, using already-mapped nodes as
 * parents where applicable. Port of `sync_category_tree_to_wc` —
 * additive-only: never deletes/reassigns an existing category or product.
 *
 * ⚠️ WRITES new categories to the real WooCommerce store — same class of
 * action as `categorizeSiteProducts`. Must only run with the user's
 * explicit go-ahead for that specific run.
 */
export async function syncCategoryTreeToWc(siteId: number): Promise<SyncCategoryTreeToWcResult> {
  const site = await prisma.site.findUnique({ where: { id: siteId } });
  if (!site) throw new Error(`سایت با id=${siteId} پیدا نشد`);

  const creds = decryptSiteCredentials(site);
  const wc = new WooCommerceClient({ wpUrl: creds.wpUrl, wcKey: creds.wcKey, wcSecret: creds.wcSecret });

  const wcCategories = await wc.getCategories();
  const countByWcId = new Map(wcCategories.map((c) => [c.id, (c['count'] as number | undefined) ?? 0]));

  const { termToWc, notes } = await resolveExistingWcMapping(siteId, countByWcId);

  const nodes = await prisma.taxonomyTerm.findMany({ where: { kind: 'category' }, orderBy: { level: 'asc' } });

  let created = 0;
  let reused = 0;
  let failed = 0;
  for (const n of nodes) {
    if (termToWc.has(n.id)) {
      reused++;
      continue;
    }
    const parentWcId = n.parentId ? (termToWc.get(n.parentId) ?? 0) : 0;
    try {
      const newCat = await wc.createCategory(n.nameFa, parentWcId);
      termToWc.set(n.id, newCat.id);
      await prisma.taxonomyMap.create({
        data: { siteId, kind: 'category', wcTermId: newCat.id, wcTermName: n.nameFa, taxonomyTermId: n.id },
      });
      created++;
    } catch {
      failed++;
    }
  }

  return { created, reused, failed, notes };
}

export type MapSiteCategoriesResult = { mapped: number; unmapped: string[] };

/**
 * Maps a site's existing WooCommerce categories (matched by name) onto
 * our internal taxonomy. Port of `map_site_categories` — read-only
 * against WooCommerce (`getCategories`); the only write is to our own
 * `taxonomy_maps`, so (unlike `syncCategoryTreeToWc`) this is safe to run
 * live without special gating, same risk class as `fetchWpProductIds`.
 */
export async function mapSiteCategories(
  siteId: number,
  categoryMap: Record<string, string> = OXYGEN_CATEGORY_MAP,
): Promise<MapSiteCategoriesResult> {
  const site = await prisma.site.findUnique({ where: { id: siteId } });
  if (!site) throw new Error(`سایت با id=${siteId} پیدا نشد`);

  const creds = decryptSiteCredentials(site);
  const wc = new WooCommerceClient({ wpUrl: creds.wpUrl, wcKey: creds.wcKey, wcSecret: creds.wcSecret });
  const wcCategories = await wc.getCategories();

  let mapped = 0;
  const unmapped: string[] = [];
  for (const cat of wcCategories) {
    const targetPath = categoryMap[cat.name];
    if (!targetPath) {
      unmapped.push(cat.name);
      continue;
    }
    const node = await prisma.taxonomyTerm.findFirst({ where: { kind: 'category', fullPath: targetPath } });
    if (!node) {
      unmapped.push(`${cat.name} (نود ${targetPath} پیدا نشد)`);
      continue;
    }
    await prisma.taxonomyMap.upsert({
      where: { siteId_kind_wcTermId: { siteId, kind: 'category', wcTermId: cat.id } },
      create: { siteId, kind: 'category', wcTermId: cat.id, wcTermName: cat.name, taxonomyTermId: node.id },
      update: { wcTermName: cat.name, taxonomyTermId: node.id },
    });
    mapped++;
  }

  return { mapped, unmapped };
}
