// src/lib/site-utils.ts

/**
 * عنوان قابل نمایش سایت در UI
 * اولویت: domain > aaPanelSiteName > subdomain
 */
export function getSiteDisplayName(site: {
  domain?: string | null;
  aaPanelSiteName?: string | null;
  subdomain: string;
}): string {
  if (site.domain) return site.domain;
  if (site.aaPanelSiteName) return site.aaPanelSiteName;
  return site.subdomain;
}

/**
 * آدرس کامل سایت برای لینک‌ها (WP Admin و غیره)
 * اولویت: domain > aaPanelSiteName > subdomain.baseDomain
 *
 * Both current call sites (components/sites/site-card.tsx and
 * app/(protected)/dashboard/sites/[id]/page.tsx) are client components, so
 * the default reads NEXT_PUBLIC_PANEL_BASE_DOMAIN — the client-visible
 * counterpart of the server-side AATILIS_PANEL_BASE_DOMAIN (see
 * app/api/sites/route.ts) — rather than hardcoding a tenant's domain here.
 */
export function getSiteUrl(
  site: {
    domain?: string | null;
    aaPanelSiteName?: string | null;
    subdomain: string;
  },
  baseDomain = process.env.NEXT_PUBLIC_PANEL_BASE_DOMAIN ?? 'aatilis.ir',
): string {
  if (site.domain) return `https://${site.domain}`;
  if (site.aaPanelSiteName) return `https://${site.aaPanelSiteName}`;
  return `https://${site.subdomain}.${baseDomain}`;
}
