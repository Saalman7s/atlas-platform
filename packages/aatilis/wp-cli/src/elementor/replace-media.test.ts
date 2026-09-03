import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { replaceMediaInTree } from './replace-media';
import { findNodePath, getNodeAtPath } from './tree';
import type { ElementorNode } from './types';

// Real production tree (about.json, post "About us") containing genuine
// `{id, url}` image fields — a wd_team_member avatar and a section
// background image — not hand-rolled fixtures.
const aboutTree: ElementorNode[] = JSON.parse(
  readFileSync(join(__dirname, '__fixtures__/about.json'), 'utf8'),
);

describe('replaceMediaInTree', () => {
  it('updates both id and url on the real avatar field', () => {
    const { tree, updatedCount } = replaceMediaInTree(aboutTree, 29062, {
      id: 40001,
      url: 'https://cdn.example.com/uploads/avatar-yasin-v2.png',
    });

    expect(updatedCount).toBe(1);
    const path = findNodePath(tree, '180708f')!;
    const image = getNodeAtPath(tree, path).settings!.image as { id: unknown; url: string };

    // The trap: replacing only `url` is invisible on the live site because
    // the frontend resolves the image from `id`, not the cached url string.
    // This is the assertion that would fail if replaceMediaInTree ever
    // regressed to a url-only string replace.
    expect(image.id).toBe(40001);
    expect(image.url).toBe('https://cdn.example.com/uploads/avatar-yasin-v2.png');
  });

  it('leaves unrelated image fields with a different id untouched', () => {
    const { tree } = replaceMediaInTree(aboutTree, 29062, {
      id: 40001,
      url: 'https://cdn.example.com/uploads/avatar-yasin-v2.png',
    });
    const backgroundPath = findNodePath(tree, '0aaf669')!;
    const background = getNodeAtPath(tree, backgroundPath).settings!.background_image as {
      id: unknown;
      url: string;
    };
    expect(background.id).toBe(29058);
    expect(background.url).toContain('section-background-1.jpg');
  });

  it('does not mutate the input tree', () => {
    const before = JSON.stringify(aboutTree);
    replaceMediaInTree(aboutTree, 29062, { id: 1, url: 'https://x/y.png' });
    expect(JSON.stringify(aboutTree)).toBe(before);
  });

  it('reports zero updates for an id that is not referenced anywhere', () => {
    const { updatedCount } = replaceMediaInTree(aboutTree, 999999999, {
      id: 1,
      url: 'https://x/y.png',
    });
    expect(updatedCount).toBe(0);
  });

  it('demonstrates the trap: a url-only string replacement leaves `id` stale', () => {
    // This simulates the exact broken approach the source project's README
    // describes: copy the file under a new name, str_replace the old url
    // string for the new one everywhere in the JSON, and assume that's
    // enough. It is not — the frontend still shows the old attachment
    // because `id` was never touched.
    const raw = JSON.stringify(aboutTree);
    const oldUrl = 'http://localhost:8008/wp-content/uploads/2026/07/avatar-yasin.png';
    const newUrl = 'https://cdn.example.com/uploads/avatar-yasin-v2.png';
    expect(raw).toContain(oldUrl);

    const naivelyPatched: ElementorNode[] = JSON.parse(raw.split(oldUrl).join(newUrl));
    const path = findNodePath(naivelyPatched, '180708f')!;
    const image = getNodeAtPath(naivelyPatched, path).settings!.image as { id: unknown; url: string };

    expect(image.url).toBe(newUrl); // the url did change...
    expect(image.id).toBe(29062); // ...but `id` — the field the frontend actually reads — did not
  });
});
