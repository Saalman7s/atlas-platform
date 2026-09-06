import contentGenerated from './generated/arka-content.json';
import mediaGenerated from './generated/arka-media.json';
import pageUrlsGenerated from './generated/arka-page-urls.json';

import { SiteSpecSchema, type SiteSpec, type PageSpec } from './schema';

/**
 * The concrete spec for "گروه مالی آرکا" (Arka Financial Group) — the golden-test
 * fixture business. `content` and `media` are imported verbatim from
 * scripts/extract-arka-template.mjs's output: every string in them is a byte-exact
 * substring of the original wp-builder JSON, never hand-retyped, so
 * applyTemplate(arkaCorporate, arkaSpec) reproducing the 14 original files is
 * correct by construction rather than by luck.
 *
 * Hand-authored below: brand/contact/social/pages/menu — small, well-known
 * identity fields (see /home/saeed/projects/wp-builder/site.config.json).
 */

/**
 * Real Persian page titles (phase 2, AI_SITE_BUILDER.md §9.6's "فاز ۲/۳ باید
 * این‌ها را با عنوان واقعی پر کند"). Nav pages use short menu-style titles
 * (matching /home/saeed/projects/wp-builder/provision.sh's original
 * `make_page` calls); the five service-detail pages use their own H1 text
 * (verbatim from each page's first `wd_title` widget) since they aren't in
 * the nav and a descriptive title serves SEO/browser-tab use better there.
 */
const PAGE_TITLES: Record<string, string> = {
  home: 'خانه',
  about: 'درباره ما',
  services: 'خدمات',
  careers: 'استخدام',
  contact: 'تماس با ما',
  blog: 'وبلاگ',
  'accounting-services': 'خدمات حسابداری',
  'tax-services': 'خدمات مالیاتی',
  'financial-consulting': 'مشاوره مالی و مدیریتی',
  'business-financial-solutions': 'راهکارهای مالی کسب‌وکار',
  'arka-academy': 'آکادمی آرکا',
};

function pageTitle(key: string): string {
  const title = PAGE_TITLES[key];
  if (!title) throw new Error(`pageTitle: no title mapped for page key "${key}"`);
  return title;
}

const arkaSpecInput = {
  brand: {
    name: 'گروه مالی آرکا',
    tagline: 'آرکا، معمار نظم مالی',
    colors: {
      primaryNavy: '#16233A',
      silver: '#B8BCC4',
      matteGold: '#C9A87C',
      heading: '#16233A',
      text: '#3A3A3A',
      background: '#FFFFFF',
      cardBackground: '#FFFFFF',
    },
    button: {
      bg: '#16233A',
      text: '#FFFFFF',
      hoverBg: '#C9A87C',
      hoverText: '#16233A',
    },
    font: {
      primary: 'IRYekanBakh',
      fallback: 'Vazirmatn',
    },
  },
  contact: {
    phones: ['09935292734', '09055287403'],
  },
  social: {
    instagram: { handle: 'FinancialArca', url: 'https://instagram.com/FinancialArca' },
    telegram: { handle: 'FinancialArca', url: 'https://t.me/FinancialArca' },
    rubika: { handle: 'FinancialArca', url: 'https://rubika.ir/FinancialArca' },
  },
  menu: {
    // WP nav-menu slug ("منوی-اصلی" = "main menu"), percent-encoded exactly as
    // WordPress stores it for a non-Latin menu title — copied verbatim from
    // header.json's original menu_id value, never decoded/retyped.
    mainMenuSlug: '%d9%85%d9%86%d9%88%db%8c-%d8%a7%d8%b5%d9%84%db%8c',
  },
  pages: Object.fromEntries(
    Object.entries(pageUrlsGenerated as Record<string, string>).map(([key, url]) => [
      key,
      { key, title: pageTitle(key), role: pageRole(key), url },
    ]),
  ),
  media: mediaGenerated,
  content: contentGenerated,
} satisfies SiteSpec;

function pageRole(key: string): PageSpec['role'] {
  if (key === 'home') return 'home';
  if (key === 'about') return 'about';
  if (key === 'services') return 'services-index';
  if (key === 'careers') return 'careers';
  if (key === 'contact') return 'contact';
  if (key === 'blog') return 'blog';
  return 'service-detail';
}

export const arkaSpec: SiteSpec = SiteSpecSchema.parse(arkaSpecInput);
