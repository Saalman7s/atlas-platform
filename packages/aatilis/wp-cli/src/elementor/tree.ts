import type { ElementorNode } from './types';

/**
 * A cons-list representation of a path (chain of `elements[]` indices).
 * Used instead of copying an array at every stack push during search — with
 * a plain `[...path, i]` per push, a chain N levels deep costs O(N) per
 * push and O(N^2) total. A linked list makes each push O(1); the array is
 * only materialized once, when a match is found.
 */
interface PathLink {
  index: number;
  parent: PathLink | null;
}

function pathLinkToArray(link: PathLink | null): number[] {
  const path: number[] = [];
  for (let cur = link; cur !== null; cur = cur.parent) {
    path.unshift(cur.index);
  }
  return path;
}

/**
 * Read-only pass 1: locate a node by id and return its "path" — the chain
 * of `elements[]` indices from the root down to it. Implemented as an
 * explicit stack (iterative DFS), not function recursion, so depth is
 * bounded by heap, not call stack. A real bug in the source project used a
 * recursive `foreach (&$n)` that mutated the array *while* walking it,
 * which under some shapes created a self-referential structure and blew
 * the PHP call stack ("Maximum function nesting level"). Splitting search
 * (read-only) from mutation (index-based) into two passes — and making the
 * search itself non-recursive — makes that whole bug class structurally
 * impossible here, at any tree depth.
 */
export function findNodePath(tree: ElementorNode[], targetId: string): number[] | null {
  const stack: Array<{ node: ElementorNode; link: PathLink }> = [];
  for (let i = tree.length - 1; i >= 0; i--) {
    stack.push({ node: tree[i], link: { index: i, parent: null } });
  }
  while (stack.length > 0) {
    const { node, link } = stack.pop()!;
    if (node.id === targetId) return pathLinkToArray(link);
    const children = node.elements;
    if (children) {
      for (let i = children.length - 1; i >= 0; i--) {
        stack.push({ node: children[i], link: { index: i, parent: link } });
      }
    }
  }
  return null;
}

/** Read-only: walk a path to fetch the node at it (no mutation). */
export function getNodeAtPath(tree: ElementorNode[], path: number[]): ElementorNode {
  if (path.length === 0) throw new Error('getNodeAtPath: empty path');
  let node = tree[path[0]];
  for (let i = 1; i < path.length; i++) {
    if (!node.elements) throw new Error(`getNodeAtPath: no elements at depth ${i}`);
    node = node.elements[path[i]];
  }
  return node;
}

/**
 * Pass 2: replace the node at `path` with `replacement`, in a plain loop —
 * no recursion, no traversal. Only the ancestors on the path are shallow
 * cloned (structural sharing for everything else), so this never risks the
 * mutate-in-place-while-iterating shape that caused the original bug.
 */
export function replaceNodeAtPath(
  tree: ElementorNode[],
  path: number[],
  replacement: ElementorNode,
): ElementorNode[] {
  if (path.length === 0) throw new Error('replaceNodeAtPath: empty path');

  const newTree = [...tree];
  let siblings: ElementorNode[] = newTree;

  for (let depth = 0; depth < path.length - 1; depth++) {
    const idx = path[depth];
    const original = siblings[idx];
    const cloned: ElementorNode = { ...original, elements: original.elements ? [...original.elements] : [] };
    siblings[idx] = cloned;
    siblings = cloned.elements!;
  }

  const lastIdx = path[path.length - 1];
  siblings[lastIdx] = replacement;
  return newTree;
}
