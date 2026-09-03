import { randomBytes } from 'node:crypto';
import type { ElementorNode } from './types';
import { findNodePath, getNodeAtPath, replaceNodeAtPath } from './tree';

/** Elementor node ids are lowercase 7-hex-character strings. */
function generateElementorId(): string {
  return randomBytes(4).toString('hex').slice(0, 7);
}

export interface WrapWithLinkArgs {
  /** id of the widget to wrap (e.g. a wd_infobox card) */
  targetWidgetId: string;
  url: string;
  isExternal?: boolean;
  nofollow?: boolean;
  /** override the generated wrapper id — for deterministic tests only */
  wrapperId?: string;
}

/**
 * WoodMart's `wd_infobox` widget has no link control at all (confirmed in
 * its source, class-infobox.php — unlike wd_infobox_carousel, it never
 * registers a `link`/`btn_link` control), so there is no settings key that
 * makes a bare wd_infobox clickable, even by hand-editing
 * `_elementor_data`. The only working fix is structural: wrap the widget in
 * an Elementor Container with `settings.html_tag` explicitly set to `"a"`
 * (containers only render as an `<a>` when this is set explicitly — merely
 * setting `settings.link` without it has no effect) and `settings.link` set
 * to the target URL.
 *
 * Uses the two-pass primitives from ./tree.ts: pass 1 (findNodePath) is
 * read-only, pass 2 (replaceNodeAtPath) is an index-based loop. The source
 * project's first attempt combined search and mutation in one recursive
 * `foreach (&$n)` pass and produced a self-referential array that stack
 * overflowed PHP; this function cannot repeat that because it never mutates
 * while it searches.
 */
export function wrapWithLink(tree: ElementorNode[], args: WrapWithLinkArgs): ElementorNode[] {
  const path = findNodePath(tree, args.targetWidgetId);
  if (!path) {
    throw new Error(`wrapWithLink: widget "${args.targetWidgetId}" not found in tree`);
  }
  const target = getNodeAtPath(tree, path);

  const wrapper: ElementorNode = {
    id: args.wrapperId ?? generateElementorId(),
    elType: 'container',
    isInner: false,
    settings: {
      html_tag: 'a',
      link: {
        url: args.url,
        is_external: args.isExternal ? '1' : '',
        nofollow: args.nofollow ? '1' : '',
      },
    },
    elements: [target],
  };

  return replaceNodeAtPath(tree, path, wrapper);
}
