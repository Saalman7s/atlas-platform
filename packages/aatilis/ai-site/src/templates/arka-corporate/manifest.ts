import type { ElementorNode } from '@aatilis/wp-cli';

import homeJson from './pages/home.json';
import aboutJson from './pages/about.json';
import contactJson from './pages/contact.json';
import servicesJson from './pages/services.json';
import careersJson from './pages/careers.json';
import accountingServicesJson from './pages/accounting-services.json';
import taxServicesJson from './pages/tax-services.json';
import financialConsultingJson from './pages/financial-consulting.json';
import businessFinancialSolutionsJson from './pages/business-financial-solutions.json';
import arkaAcademyJson from './pages/arka-academy.json';

import footerJson from './site/footer.json';
import popupJson from './site/popup.json';
import headerJson from './site/header.json';
import themeSettingsJson from './site/theme-settings.json';

/** Page keys this template ships, in the same order as arka-pages/*.json. */
export const ARKA_PAGE_KEYS = [
  'home',
  'about',
  'contact',
  'services',
  'careers',
  'accounting-services',
  'tax-services',
  'financial-consulting',
  'business-financial-solutions',
  'arka-academy',
] as const;

export type ArkaPageKey = (typeof ARKA_PAGE_KEYS)[number];

/**
 * Page template bodies, still containing `{{path.to.spec.value}}` placeholders —
 * see applyTemplate in ../../apply/elementor-adapter.ts. Each is a raw JSON tree
 * (untyped `unknown[]` here on purpose: while placeholders remain, string leaves
 * that will resolve to numbers/objects at apply-time don't type-check as
 * ElementorNode yet).
 */
export const ARKA_PAGE_TEMPLATES: Record<ArkaPageKey, unknown[]> = {
  home: homeJson as unknown[],
  about: aboutJson as unknown[],
  contact: contactJson as unknown[],
  services: servicesJson as unknown[],
  careers: careersJson as unknown[],
  'accounting-services': accountingServicesJson as unknown[],
  'tax-services': taxServicesJson as unknown[],
  'financial-consulting': financialConsultingJson as unknown[],
  'business-financial-solutions': businessFinancialSolutionsJson as unknown[],
  'arka-academy': arkaAcademyJson as unknown[],
};

/** Site-wide building blocks: header/footer/popup/theme settings. */
export const ARKA_SITE_TEMPLATES = {
  /** WoodMart header-builder tree (`whb_header_<id>` option) — not an Elementor tree. */
  header: headerJson as Record<string, unknown>,
  /** cms_block Elementor content — same shape as a page. */
  footer: footerJson as unknown[],
  /** cms_block Elementor content — same shape as a page. */
  popup: popupJson as unknown[],
  /** Flat WoodMart theme-option dump (`xts-woodmart-options`-adjacent export). */
  themeSettings: themeSettingsJson as Record<string, unknown>,
};

export interface SiteTemplateManifest {
  slug: string;
  name: string;
  businessTypes: string[];
  themeSlug: string;
  requiredPlugins: string[];
  pages: Array<{ key: ArkaPageKey; role: string }>;
  /**
   * Human-readable title for the WP nav menu the builder creates (`wp menu
   * create`). Template-owned, not SiteSpec-owned: it's boilerplate ("Main
   * Menu"), not business content, and WordPress's `sanitize_title()` must
   * turn it into exactly `spec.menu.mainMenuSlug` (deterministic given the
   * same string) since the header widget already has that slug baked in as
   * a placeholder target — see docs/aatilis-panel/plans/AI_SITE_BUILDER.md §9.
   */
  mainMenuTitle: string;
  /** Nav items, in order, by page key — a subset of `pages` (service-detail pages are reached via cards, not top nav). */
  navPageKeys: ArkaPageKey[];
  /**
   * The exact `whb_header_<ID>` option name this template's header content
   * was authored for. The numeric ID is an arbitrary value WoodMart's header
   * builder assigned once on the source site — it never needs to change on a
   * new site (it's just an option key, not a WordPress post/entity id that
   * WordPress itself allocates), so the applier reuses it verbatim rather
   * than trying to script the header-builder UI to mint a fresh one.
   */
  headerOptionName: string;
  /**
   * WordPress requires a child theme's parent to be installed alongside it
   * (even though only the child is activated) — phase 1's manifest had
   * `woodmart-child` incorrectly listed under `requiredPlugins` (it's a
   * theme, `wp plugin install` would reject it). Fixed here in phase 2:
   * `themeSlug` is the theme actually activated (the child, since
   * customizations live there), `parentThemeSlug` is installed but left
   * inactive.
   */
  parentThemeSlug?: string;
}

/**
 * Metadata only — no Prisma/DB concerns here (phase 2). Mirrors the shape the
 * planned `SiteTemplate` model (docs/aatilis-panel/plans/AI_SITE_BUILDER.md §9)
 * will eventually be seeded from.
 */
export const arkaCorporateManifest: SiteTemplateManifest = {
  slug: 'arka-corporate',
  name: 'آرکا — شرکت خدمات مالی',
  businessTypes: ['accounting', 'financial-consulting', 'tax-advisory', 'professional-services'],
  themeSlug: 'woodmart-child',
  parentThemeSlug: 'woodmart',
  // Free Elementor only: confirmed by walking every page/header/footer/popup
  // JSON in this template — every widgetType is either core Elementor
  // (`html`, `text-editor`, `video`) or a free WoodMart-bundled widget
  // (`wd_*`), never an Elementor Pro one. `elementor-pro` was in phase 1's
  // manifest (inherited from wp-builder/site.config.json) but isn't
  // load-bearing for this template, and its activation needs the ionCube
  // Loader PHP extension, which the aaPanel laptop test target doesn't have
  // — confirmed live (activation failed with "the ionCube Loader for PHP
  // needs to be installed"). Dropped rather than left as a doomed step.
  requiredPlugins: ['elementor'],
  pages: [
    { key: 'home', role: 'home' },
    { key: 'about', role: 'about' },
    { key: 'services', role: 'services-index' },
    { key: 'careers', role: 'careers' },
    { key: 'contact', role: 'contact' },
    { key: 'accounting-services', role: 'service-detail' },
    { key: 'tax-services', role: 'service-detail' },
    { key: 'financial-consulting', role: 'service-detail' },
    { key: 'business-financial-solutions', role: 'service-detail' },
    { key: 'arka-academy', role: 'service-detail' },
  ],
  mainMenuTitle: 'منوی اصلی',
  navPageKeys: ['home', 'about', 'services', 'careers', 'contact'],
  headerOptionName: 'whb_header_713597',
};

export type { ElementorNode };
