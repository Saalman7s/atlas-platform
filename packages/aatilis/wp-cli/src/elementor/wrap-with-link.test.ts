import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { wrapWithLink } from './wrap-with-link';
import { findNodePath, getNodeAtPath, replaceNodeAtPath } from './tree';
import type { ElementorNode } from './types';

// Real production tree (services.json, post ID 7) *after* the five
// wd_infobox service cards were wrapped in link containers — this is the
// exact ground truth exported from the live site.
const servicesTreeAfter: ElementorNode[] = JSON.parse(
  readFileSync(join(__dirname, '__fixtures__/services.json'), 'utf8'),
);

// The five real wrapper-container-id -> {widget id, target url} pairs,
// taken directly from services.json.
const REAL_WRAPS: Array<{ wrapperId: string; widgetId: string; url: string }> = [
  {
    wrapperId: '162a6d1',
    widgetId: '5b09fcf',
    url: 'http://localhost:8008/%d8%ae%d8%af%d9%85%d8%a7%d8%aa-%d8%ad%d8%b3%d8%a7%d8%a8%d8%af%d8%a7%d8%b1%db%8c-%d8%a2%d8%b1%da%a9%d8%a7/',
  },
  {
    wrapperId: '27587d7',
    widgetId: '2c0f54',
    url: 'http://localhost:8008/%d8%ae%d8%af%d9%85%d8%a7%d8%aa-%d9%85%d8%a7%d9%84%db%8c%d8%a7%d8%aa%db%8c-%d8%a2%d8%b1%da%a9%d8%a7/',
  },
  {
    wrapperId: '70476a3',
    widgetId: '7fe8ce6',
    url: 'http://localhost:8008/%d9%85%d8%b4%d8%a7%d9%88%d8%b1%d9%87-%d9%85%d8%a7%d9%84%db%8c-%d9%88-%d9%85%d8%af%db%8c%d8%b1%db%8c%d8%aa%db%8c-%d8%a2%d8%b1%da%a9%d8%a7/',
  },
  {
    wrapperId: '75583c3',
    widgetId: 'b90a261',
    url: 'http://localhost:8008/%d8%b1%d8%a7%d9%87%da%a9%d8%a7%d8%b1%d9%87%d8%a7%db%8c-%d9%85%d8%a7%d9%84%db%8c-%da%a9%d8%b3%d8%a8-%d9%88-%da%a9%d8%a7%d8%b1-%d8%a2%d8%b1%da%a9%d8%a7/',
  },
  {
    wrapperId: '5eff2d4',
    widgetId: 'a91c693',
    url: 'http://localhost:8008/%d8%a2%da%a9%d8%a7%d8%af%d9%85%db%8c-%d8%a2%d8%b1%da%a9%d8%a7/',
  },
];

/** Undo the real wrapping to reconstruct the pre-fix state: five bare wd_infobox widgets. */
function buildUnwrappedTree(): ElementorNode[] {
  let tree = servicesTreeAfter;
  for (const { wrapperId } of REAL_WRAPS) {
    const path = findNodePath(tree, wrapperId)!;
    const wrapper = getNodeAtPath(tree, path);
    const bareWidget = wrapper.elements![0];
    tree = replaceNodeAtPath(tree, path, bareWidget);
  }
  return tree;
}

describe('wrapWithLink', () => {
  it('wraps a bare wd_infobox in a container with html_tag "a" and the right link', () => {
    const before = buildUnwrappedTree();
    const after = wrapWithLink(before, {
      targetWidgetId: '5b09fcf',
      url: REAL_WRAPS[0].url,
      wrapperId: REAL_WRAPS[0].wrapperId,
    });

    const wrapperPath = findNodePath(after, REAL_WRAPS[0].wrapperId)!;
    const wrapper = getNodeAtPath(after, wrapperPath);

    expect(wrapper.elType).toBe('container');
    expect(wrapper.settings!.html_tag).toBe('a');
    expect((wrapper.settings!.link as { url: string }).url).toBe(REAL_WRAPS[0].url);
    expect(wrapper.elements).toHaveLength(1);
    expect(wrapper.elements![0].id).toBe('5b09fcf');
    expect(wrapper.elements![0].widgetType).toBe('wd_infobox');
  });

  it('rewrapping all five real cards from the unwrapped state reproduces the exact production tree', () => {
    let tree = buildUnwrappedTree();
    // sanity: unwrapping really did remove all five wrapper containers
    for (const { wrapperId } of REAL_WRAPS) {
      expect(findNodePath(tree, wrapperId)).toBeNull();
    }

    for (const { wrapperId, widgetId, url } of REAL_WRAPS) {
      tree = wrapWithLink(tree, { targetWidgetId: widgetId, url, wrapperId });
    }

    // Full structural equality against the real, live-exported ground truth.
    expect(tree).toEqual(servicesTreeAfter);
  });

  it('throws a clear error instead of silently no-op-ing when the target id is missing', () => {
    expect(() =>
      wrapWithLink(servicesTreeAfter, { targetWidgetId: 'does-not-exist', url: 'https://x/' }),
    ).toThrow(/does-not-exist/);
  });

  it('generates a plausible random id when none is supplied', () => {
    const before = buildUnwrappedTree();
    const after = wrapWithLink(before, { targetWidgetId: '5b09fcf', url: 'https://x/' });
    const widgetPath = findNodePath(after, '5b09fcf')!;
    const wrapperPath = widgetPath.slice(0, -1);
    const wrapper = getNodeAtPath(after, wrapperPath);
    expect(wrapper.id).toMatch(/^[0-9a-f]{7}$/);
  });
});
