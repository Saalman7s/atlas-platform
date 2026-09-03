import { replaceMediaInTree, encodeElementorData, type ElementorNode } from '@aatilis/wp-cli';

import type { SiteSpec } from '../spec/schema';
import { substitute } from './placeholder';
import mediaBindingsGenerated from '../spec/generated/arka-media-bindings.json';

/**
 * This module is the only place allowed to know what Elementor/WoodMart data
 * looks like (docs/aatilis-panel/plans/AI_SITE_BUILDER.md §4) — SiteSpec itself
 * stays free of widgetType/elId/`_elementor_data` shape. Tree traversal/editing
 * is delegated to @aatilis/wp-cli, not reimplemented here.
 */

export interface MediaBinding {
  oldId: number | string;
  key: string;
}

/** Per-template-file list of {oldId, key} pairs — which media.* spec entry replaces which baked-in attachment id. */
export type MediaBindings = Record<string, MediaBinding[]>;

const bindings = mediaBindingsGenerated as MediaBindings;

/**
 * Resolves `{{...}}` placeholders (colors, text, links) against `spec`, then
 * fixes up media: every `{oldId, key}` binding for this file is applied via
 * @aatilis/wp-cli's replaceMediaInTree, which updates the paired `id` *and*
 * `url` together (the "id wins over url" trap this package exists to avoid —
 * see AI_SITE_BUILDER.md §5, trap #3) rather than a naive string swap.
 */
export function applyElementorTree(template: ElementorNode[], spec: SiteSpec, bindingsKey: string): ElementorNode[] {
  let tree = substitute(template, spec);
  for (const binding of bindings[bindingsKey] ?? []) {
    const media = spec.media[binding.key];
    if (!media) throw new Error(`applyElementorTree: spec.media["${binding.key}"] missing (binding for ${bindingsKey})`);
    tree = replaceMediaInTree(tree, binding.oldId, media).tree;
  }
  return tree;
}

/**
 * Generic apply for any non-Elementor JSON shape (the WoodMart header-builder
 * tree, the flat theme-settings option dump). replaceMediaInTree can't walk
 * these (it expects ElementorNode[].settings/.elements), so their media goes
 * through the same placeholder mechanism as their text/color/link fields —
 * see scripts/extract-arka-template.mjs's ELEMENTOR_SHAPED_FILES split.
 */
export function applyGeneric<T>(template: T, spec: SiteSpec): T {
  return substitute(template, spec);
}

export interface AppliedSite {
  pages: Record<string, ElementorNode[]>;
  header: Record<string, unknown>;
  footer: ElementorNode[];
  popup: ElementorNode[];
  themeSettings: Record<string, unknown>;
}

/**
 * Applies every piece of the arka-corporate template against `spec`, producing
 * the full set of trees ready to hand to @aatilis/wp-cli's WP-CLI command
 * builders (phase 2). Golden-test entry point: for the arkaSpec fixture, each
 * value here must equal the corresponding original wp-builder JSON file.
 */
export function applyTemplate(
  pageTemplates: Record<string, unknown[]>,
  siteTemplates: {
    header: Record<string, unknown>;
    footer: unknown[];
    popup: unknown[];
    themeSettings: Record<string, unknown>;
  },
  spec: SiteSpec,
): AppliedSite {
  const pages: Record<string, ElementorNode[]> = {};
  for (const [key, template] of Object.entries(pageTemplates)) {
    pages[key] = applyElementorTree(template as ElementorNode[], spec, `page__${key}`);
  }
  return {
    pages,
    header: applyGeneric(siteTemplates.header, spec),
    footer: applyElementorTree(siteTemplates.footer as ElementorNode[], spec, 'site__footer'),
    popup: applyElementorTree(siteTemplates.popup as ElementorNode[], spec, 'site__popup'),
    themeSettings: applyGeneric(siteTemplates.themeSettings, spec),
  };
}

/** Re-exported for callers that only need the canonical Elementor serialization step. */
export { encodeElementorData };
