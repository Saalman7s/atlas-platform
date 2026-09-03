import { describe, it, expect } from 'vitest';
import { substitute, resolvePlaceholderExpr } from './placeholder';
import type { SiteSpec } from '../spec/schema';

const spec = {
  brand: {
    name: 'ب', tagline: 'ت',
    colors: { primaryNavy: '#111111', silver: '#222222', matteGold: '#333333', heading: '#111111', text: '#444444', background: '#fff', cardBackground: '#fff' },
    button: { bg: '#111111', text: '#fff', hoverBg: '#333333', hoverText: '#111111' },
    font: { primary: 'X', fallback: 'Y' },
  },
  contact: { phones: ['09121234567'] },
  social: { instagram: { handle: 'h', url: 'https://instagram.com/h' } },
  pages: { about: { key: 'about', title: 'About', role: 'about', url: 'http://example.com/%d8%aa%d8%b3%d8%aa/' } },
  menu: { mainMenuSlug: 'main' },
  media: { logo: { id: 5, url: 'http://x/logo.png' } },
  content: { home: { f0: 'سلام' } },
} as unknown as SiteSpec;

describe('substitute', () => {
  it('resolves a whole-value placeholder to its native type (object)', () => {
    const out = substitute({ image: '{{media.logo}}' }, spec);
    expect(out.image).toEqual({ id: 5, url: 'http://x/logo.png' });
  });

  it('interpolates a placeholder embedded in a larger string', () => {
    const out = substitute({ note: 'رنگ: {{brand.colors.primaryNavy}} است' }, spec);
    expect(out.note).toBe('رنگ: #111111 است');
  });

  it('applies the tel filter', () => {
    expect(resolvePlaceholderExpr(spec, 'contact.phones.0|tel')).toBe('tel:+989121234567');
  });

  it('applies the path filter, decoding percent-encoding back to Unicode', () => {
    expect(resolvePlaceholderExpr(spec, 'pages.about.url|path')).toBe('/تست/');
  });

  it('preserves key order across a substitution (no key added/removed/reordered)', () => {
    const input = { b: '1', a: '{{content.home.f0}}', c: '3' };
    const out = substitute(input, spec);
    expect(Object.keys(out)).toEqual(['b', 'a', 'c']);
  });

  it('throws for an unresolvable path', () => {
    expect(() => resolvePlaceholderExpr(spec, 'nope.nope')).toThrow();
  });
});
