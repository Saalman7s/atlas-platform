import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { encodeElementorData, type ElementorNode } from '@aatilis/wp-cli';

import { arkaSpec } from '../spec/arka';
import { ARKA_PAGE_TEMPLATES, ARKA_SITE_TEMPLATES, ARKA_PAGE_KEYS } from '../templates/arka-corporate/manifest';
import { applyElementorTree, applyGeneric } from './elementor-adapter';

/**
 * 🎯 Golden test (AI_SITE_BUILDER.md §10, phase 1 pass criterion):
 * applyTemplate(arkaCorporate, arkaSpec) must reproduce the original 14
 * wp-builder JSON files exactly. Comparison is done on parsed+re-encoded JSON
 * (via encodeElementorData for the 10 Elementor-shaped files, plain
 * JSON.stringify for the 4 config-shaped ones) rather than on the raw fixture
 * bytes, so incidental formatting differences in how the fixture was saved
 * (indentation, trailing newline) can't produce a false failure — this is
 * exactly what "پس از encodeElementorData استاندارد" in the task spec means.
 */

const FIXTURES = path.join(__dirname, '../templates/arka-corporate/__fixtures__/original');

function loadFixture(relPath: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(FIXTURES, relPath), 'utf8'));
}

describe('golden test: applyTemplate(arka-corporate, arkaSpec) === original', () => {
  for (const key of ARKA_PAGE_KEYS) {
    it(`page: ${key}.json`, () => {
      const original = loadFixture(`pages/${key}.json`) as ElementorNode[];
      const applied = applyElementorTree(ARKA_PAGE_TEMPLATES[key] as ElementorNode[], arkaSpec, `page__${key}`);
      expect(encodeElementorData(applied)).toBe(encodeElementorData(original));
    });
  }

  it('site: footer.json', () => {
    const original = loadFixture('site/footer.json') as ElementorNode[];
    const applied = applyElementorTree(ARKA_SITE_TEMPLATES.footer, arkaSpec, 'site__footer');
    expect(encodeElementorData(applied)).toBe(encodeElementorData(original));
  });

  it('site: popup.json', () => {
    const original = loadFixture('site/popup.json') as ElementorNode[];
    const applied = applyElementorTree(ARKA_SITE_TEMPLATES.popup, arkaSpec, 'site__popup');
    expect(encodeElementorData(applied)).toBe(encodeElementorData(original));
  });

  it('site: header.json', () => {
    const original = loadFixture('site/header.json');
    const applied = applyGeneric(ARKA_SITE_TEMPLATES.header, arkaSpec);
    expect(JSON.stringify(applied)).toBe(JSON.stringify(original));
  });

  it('site: theme-settings.json', () => {
    const original = loadFixture('site/theme-settings.json');
    const applied = applyGeneric(ARKA_SITE_TEMPLATES.themeSettings, arkaSpec);
    expect(JSON.stringify(applied)).toBe(JSON.stringify(original));
  });

  it('never fires --format=json-style corruption: output starts with "[{"', () => {
    const applied = applyElementorTree(ARKA_PAGE_TEMPLATES.home as ElementorNode[], arkaSpec, 'page.home');
    expect(encodeElementorData(applied).startsWith('[{')).toBe(true);
  });

  it('one parameter change changes the output (proves this is real templating, not a hardcoded copy)', () => {
    const mutatedSpec = { ...arkaSpec, brand: { ...arkaSpec.brand, colors: { ...arkaSpec.brand.colors, primaryNavy: '#000000' } } };
    const original = applyElementorTree(ARKA_PAGE_TEMPLATES.home as ElementorNode[], arkaSpec, 'page.home');
    const mutated = applyElementorTree(ARKA_PAGE_TEMPLATES.home as ElementorNode[], mutatedSpec, 'page.home');
    expect(encodeElementorData(mutated)).not.toBe(encodeElementorData(original));
  });
});
