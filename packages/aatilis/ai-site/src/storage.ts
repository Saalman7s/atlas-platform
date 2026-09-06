/**
 * Where a template's packaged JSON bundle lives in MinIO
 * (`SiteTemplate.storageKey`, docs/aatilis-panel/plans/AI_SITE_BUILDER.md §9).
 * A single conventional bucket, not a per-row field — `storageKey` alone is
 * enough to find the object. Kept as a named export (not inlined in the seed
 * script) so any future reader of these bundles uses the same convention.
 */
export const SITE_TEMPLATES_BUCKET = process.env.AATILIS_SITE_TEMPLATES_BUCKET ?? 'aatilis-site-templates';

export function templateStorageKey(slug: string, version = 'v1'): string {
  return `${slug}/${version}.json`;
}
