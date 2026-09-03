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
  themeSlug: 'woodmart',
  requiredPlugins: ['elementor', 'elementor-pro', 'woodmart-child'],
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
};

export type { ElementorNode };
