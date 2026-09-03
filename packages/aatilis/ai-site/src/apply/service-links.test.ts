import { describe, it, expect } from 'vitest';
import type { ElementorNode } from '@aatilis/wp-cli';
import { attachServiceLinks, findNode } from './service-links';

function infobox(id: string, title: string): ElementorNode {
  return { id, elType: 'widget', widgetType: 'wd_infobox', settings: { title }, elements: [] };
}

describe('attachServiceLinks', () => {
  it('wraps each bound widget in an anchor container with the given url', () => {
    const tree: ElementorNode[] = [
      { id: 'row1', elType: 'container', elements: [infobox('svc-a', 'حسابداری'), infobox('svc-b', 'مالیات')] },
    ];

    const out = attachServiceLinks(tree, [
      { widgetId: 'svc-a', url: 'https://example.com/accounting/', wrapperId: 'wrap-a' },
      { widgetId: 'svc-b', url: 'https://example.com/tax/', wrapperId: 'wrap-b' },
    ]);

    const row = out[0];
    expect(row.elements?.map((n) => n.id)).toEqual(['wrap-a', 'wrap-b']);
    const wrapA = row.elements?.[0];
    expect(wrapA?.elType).toBe('container');
    expect(wrapA?.settings?.html_tag).toBe('a');
    expect((wrapA?.settings?.link as { url: string }).url).toBe('https://example.com/accounting/');
    expect(wrapA?.elements?.[0]?.id).toBe('svc-a');

    // original widget content is untouched by the wrap
    expect(findNode(out, 'svc-a')?.settings?.title).toBe('حسابداری');
  });

  it('throws when the target widget id does not exist', () => {
    const tree: ElementorNode[] = [infobox('only', 'x')];
    expect(() => attachServiceLinks(tree, [{ widgetId: 'missing', url: '#' }])).toThrow(/not found/);
  });
});
