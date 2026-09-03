import { z } from 'zod';

/**
 * A reference to a WordPress media attachment. Deliberately just {id, url} —
 * matches @aatilis/wp-cli's MediaRef exactly, since applyTemplate hands these
 * straight to replaceMediaInTree.
 */
export const MediaRefSchema = z.object({
  id: z.union([z.number(), z.string()]),
  url: z.string(),
});
export type MediaRef = z.infer<typeof MediaRefSchema>;

export const BrandColorsSchema = z.object({
  primaryNavy: z.string(),
  silver: z.string(),
  matteGold: z.string(),
  heading: z.string(),
  text: z.string(),
  background: z.string(),
  cardBackground: z.string(),
});

export const BrandSchema = z.object({
  name: z.string(),
  tagline: z.string(),
  colors: BrandColorsSchema,
  button: z.object({
    bg: z.string(),
    text: z.string(),
    hoverBg: z.string(),
    hoverText: z.string(),
  }),
  font: z.object({
    primary: z.string(),
    fallback: z.string(),
  }),
});
export type Brand = z.infer<typeof BrandSchema>;

export const ContactSchema = z.object({
  /** National format, e.g. "09935292734" — the `tel` filter derives +98 hrefs from these. */
  phones: z.array(z.string()).min(1),
  email: z.string().optional(),
  address: z.string().optional(),
});
export type Contact = z.infer<typeof ContactSchema>;

export const SocialLinkSchema = z.object({
  handle: z.string(),
  url: z.string(),
});

export const SocialSchema = z.record(z.string(), SocialLinkSchema);
export type Social = z.infer<typeof SocialSchema>;

export const PageRoleSchema = z.enum([
  'home',
  'about',
  'services-index',
  'service-detail',
  'careers',
  'contact',
  'blog',
]);

export const PageSpecSchema = z.object({
  key: z.string(),
  title: z.string(),
  role: PageRoleSchema,
  /** Absolute URL, e.g. "http://localhost:8008/about/". Internal links resolve against this. */
  url: z.string(),
});
export type PageSpec = z.infer<typeof PageSpecSchema>;

/** Keyed by the same page key used in `content`'s `page__<key>` file keys — e.g. "home", "about". */
export const PagesSchema = z.record(z.string(), PageSpecSchema);

export const MenuSchema = z.object({
  /** WordPress nav-menu slug, percent-encoded exactly as WP stores it for non-Latin titles. */
  mainMenuSlug: z.string(),
});

/**
 * Free-form page copy, addressed by an opaque per-file field key (`f0`, `f1`, ...)
 * assigned during extraction in source order — not by any Elementor id/widget
 * name, so this stays free of Elementor vocabulary even though the values
 * originated in an Elementor tree. See docs/aatilis-panel/plans/AI_SITE_BUILDER.md
 * §9.5 for why this bag is coarse-grained rather than hand-named per field.
 */
export const ContentBagSchema = z.record(z.string(), z.record(z.string(), z.string()));

export const SiteSpecSchema = z.object({
  brand: BrandSchema,
  contact: ContactSchema,
  social: SocialSchema,
  pages: PagesSchema,
  menu: MenuSchema,
  media: z.record(z.string(), MediaRefSchema),
  content: ContentBagSchema,
});
export type SiteSpec = z.infer<typeof SiteSpecSchema>;
