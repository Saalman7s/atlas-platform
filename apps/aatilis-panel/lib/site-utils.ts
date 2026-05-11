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
 * اولویت: domain > aaPanelSiteName > subdomain.aatilis.ir
 */
export function getSiteUrl(
  site: {
    domain?: string | null;
    aaPanelSiteName?: string | null;
    subdomain: string;
  },
  baseDomain = 'aatilis.ir',
): string {
  if (site.domain) return `https://${site.domain}`;
  if (site.aaPanelSiteName) return `https://${site.aaPanelSiteName}`;
  return `https://${site.subdomain}.${baseDomain}`;
}
