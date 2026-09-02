import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findNodePath, getNodeAtPath, replaceNodeAtPath } from './tree';
import type { ElementorNode } from './types';

// Real production Elementor tree exported from the source project
// (services.json, post ID 7) — not a synthetic fixture. Its five
// `wd_infobox` cards each sit four levels deep inside nested containers.
const servicesTree: ElementorNode[] = JSON.parse(
  readFileSync(join(__dirname, '__fixtures__/services.json'), 'utf8'),
);

describe('findNodePath / getNodeAtPath (read-only pass)', () => {
  it('finds a widget nested four levels deep in the real services tree', () => {
    const path = findNodePath(servicesTree, '5b09fcf');
    expect(path).toEqual([1, 1, 0, 0]);
    expect(getNodeAtPath(servicesTree, path!).widgetType).toBe('wd_infobox');
  });

  it('finds all five known wd_infobox cards at their real paths', () => {
    const expected: Record<string, number[]> = {
      '5b09fcf': [1, 1, 0, 0],
      '2c0f54': [1, 1, 1, 0],
      '7fe8ce6': [1, 1, 2, 0],
      b90a261: [1, 2, 0, 0],
      a91c693: [1, 2, 1, 0],
    };
    for (const [id, expectedPath] of Object.entries(expected)) {
      expect(findNodePath(servicesTree, id)).toEqual(expectedPath);
    }
  });

  it('returns null for an id that does not exist, without throwing', () => {
    expect(findNodePath(servicesTree, 'does-not-exist')).toBeNull();
  });

  it('does not mutate the tree it searches', () => {
    const before = JSON.stringify(servicesTree);
    findNodePath(servicesTree, '5b09fcf');
    expect(JSON.stringify(servicesTree)).toBe(before);
  });
});

describe('replaceNodeAtPath (write pass, index-based)', () => {
  it('replaces a deeply nested real node and leaves everything else untouched', () => {
    const path = findNodePath(servicesTree, '5b09fcf')!;
    const replacement: ElementorNode = { id: 'zzzzzzz', elType: 'widget', widgetType: 'wd_title' };

    const updated = replaceNodeAtPath(servicesTree, path, replacement);

    // Read the tree back rather than trusting that replaceNodeAtPath
    // returned without throwing — this is the exact discipline the source
    // project's README calls out after the original silent-no-op bug.
    expect(findNodePath(updated, 'zzzzzzz')).toEqual(path);
    expect(findNodePath(updated, '5b09fcf')).toBeNull();

    // sibling cards at the same depth are unaffected
    expect(findNodePath(updated, '2c0f54')).toEqual([1, 1, 1, 0]);
    expect(getNodeAtPath(updated, [1, 1, 1, 0]).widgetType).toBe('wd_infobox');

    // original tree object is untouched (no in-place mutation)
    expect(findNodePath(servicesTree, '5b09fcf')).toEqual(path);
  });

  it('handles a top-level (depth-0) replacement', () => {
    const updated = replaceNodeAtPath(servicesTree, [0], {
      id: 'replaced-root',
      elType: 'container',
    });
    expect(updated[0].id).toBe('replaced-root');
    expect(servicesTree[0].id).not.toBe('replaced-root');
  });
});

describe('deep-tree regression guard (no recursion+mutate stack overflow)', () => {
  it('finds and replaces a node 50,000 levels deep without a stack overflow', () => {
    // Mirrors the exact bug shape from the source project (a recursive
    // foreach that mutated while it walked, on real data that was several
    // levels deep) but pushed far beyond any real Elementor tree's depth to
    // prove this implementation's ceiling isn't the JS call stack. A naive
    // recursive find-and-mutate-in-one-pass implementation would overflow
    // long before this depth; findNodePath's explicit stack and
    // replaceNodeAtPath's plain loop do not.
    const depth = 50_000;
    let leaf: ElementorNode = { id: 'deepest', elType: 'widget', widgetType: 'wd_title' };
    for (let i = 0; i < depth; i++) {
      leaf = { id: `n${i}`, elType: 'container', elements: [leaf] };
    }
    const deepTree: ElementorNode[] = [leaf];

    expect(() => findNodePath(deepTree, 'deepest')).not.toThrow();
    const path = findNodePath(deepTree, 'deepest')!;
    expect(path).toHaveLength(depth + 1);

    const replacement: ElementorNode = { id: 'swapped', elType: 'widget', widgetType: 'wd_text_block' };
    let updated: ElementorNode[] = [];
    expect(() => {
      updated = replaceNodeAtPath(deepTree, path, replacement);
    }).not.toThrow();
    expect(findNodePath(updated, 'swapped')).toEqual(path);
  });
});
