import { wrapWithLink, findNodePath, getNodeAtPath, type ElementorNode } from '@aatilis/wp-cli';

/**
 * Attaches a page link to a set of already-placed widgets (typically
 * `wd_infobox` service-category cards) by id, using @aatilis/wp-cli's
 * wrapWithLink — reused, not reimplemented, because `wd_infobox` has no link
 * control of its own (AI_SITE_BUILDER.md §5, trap #5).
 *
 * The arka-corporate template doesn't need this at apply time: its service
 * cards are already wrapped in the static template JSON, and the wrapper's
 * href is filled in like any other link placeholder (see
 * elementor-adapter.ts). This function exists for templates where the number
 * of service cards varies per business (a future template, or a business
 * spec with fewer/more services than arka-corporate's fixed 5) — the layout
 * can then ship *unwrapped* widgets and have applyTemplate call this to wrap
 * however many are needed. See service-links.test.ts.
 */
export function attachServiceLinks(
  tree: ElementorNode[],
  bindings: Array<{ widgetId: string; url: string; wrapperId?: string; isExternal?: boolean; nofollow?: boolean }>,
): ElementorNode[] {
  let out = tree;
  for (const binding of bindings) {
    if (!findNodePath(out, binding.widgetId)) {
      throw new Error(`attachServiceLinks: widget "${binding.widgetId}" not found in tree`);
    }
    out = wrapWithLink(out, {
      targetWidgetId: binding.widgetId,
      url: binding.url,
      isExternal: binding.isExternal,
      nofollow: binding.nofollow,
      wrapperId: binding.wrapperId,
    });
  }
  return out;
}

/** Read-only helper: fetch a node by id, for callers that want to inspect before wrapping. */
export function findNode(tree: ElementorNode[], id: string): ElementorNode | null {
  const path = findNodePath(tree, id);
  return path ? getNodeAtPath(tree, path) : null;
}
