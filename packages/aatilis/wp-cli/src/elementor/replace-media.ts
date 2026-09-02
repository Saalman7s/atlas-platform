import type { ElementorNode } from './types';

export interface MediaRef {
  id: number | string;
  url: string;
}

export interface ReplaceMediaResult {
  tree: ElementorNode[];
  updatedCount: number;
}

function isMediaRefLike(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && 'id' in value && 'url' in value;
}

/**
 * Elementor/WoodMart image fields store both `id` (attachment ID) and `url`
 * (a display cache) — e.g. `{"id": 7441, "url": ".../lawyer-phone-call.svg"}`.
 * The frontend resolves the real URL from `id` via wp_get_attachment_image(),
 * so replacing only the `url` string (e.g. with a naive string-replace pass
 * over the JSON) has zero effect on the live site: `id` still points at the
 * old attachment. This function updates both, on every image-shaped field
 * anywhere in the tree, so any reference to the old attachment id is fixed
 * regardless of how deep it sits.
 *
 * Purely functional (returns a new tree; never mutates the input), so this
 * cannot fall into the mutate-while-traversing bug class described in
 * ./tree.ts either.
 */
export function replaceMediaInTree(
  tree: ElementorNode[],
  oldAttachmentId: number | string,
  newMedia: MediaRef,
): ReplaceMediaResult {
  let updatedCount = 0;
  const targetId = String(oldAttachmentId);

  function mapValue(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map(mapValue);
    }
    if (isMediaRefLike(value)) {
      if (String(value.id) === targetId) {
        updatedCount++;
        return { ...value, id: newMedia.id, url: newMedia.url };
      }
      const out: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(value)) out[key] = mapValue(val);
      return out;
    }
    if (typeof value === 'object' && value !== null) {
      const out: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(value)) out[key] = mapValue(val);
      return out;
    }
    return value;
  }

  function mapNode(node: ElementorNode): ElementorNode {
    return {
      ...node,
      settings: node.settings ? (mapValue(node.settings) as Record<string, unknown>) : node.settings,
      elements: node.elements ? node.elements.map(mapNode) : node.elements,
    };
  }

  const newTree = tree.map(mapNode);
  return { tree: newTree, updatedCount };
}
