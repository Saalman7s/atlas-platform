import { describe, expect, it } from 'vitest';
import { encodeElementorData } from './encode';
import type { ElementorNode } from './types';

describe('encodeElementorData', () => {
  it('keeps Persian text as raw UTF-8, not \\u-escaped', () => {
    const tree: ElementorNode[] = [
      {
        id: 'abc1234',
        elType: 'widget',
        widgetType: 'wd_title',
        settings: { title: 'حسابداری و مشاوره‌ی مالی آرکا' },
      },
    ];
    const json = encodeElementorData(tree);
    expect(json).toContain('حسابداری و مشاوره‌ی مالی آرکا');
    expect(json).not.toMatch(/\\u06/);
  });

  it('keeps forward slashes unescaped in URLs', () => {
    const tree: ElementorNode[] = [
      {
        id: 'abc1234',
        elType: 'container',
        settings: { link: { url: 'https://arka.example.com/خدمات-مالی/' } },
      },
    ];
    const json = encodeElementorData(tree);
    expect(json).toContain('"url":"https://arka.example.com/خدمات-مالی/"');
    expect(json).not.toContain('\\/');
  });

  it('round-trips through JSON.parse back to an equivalent tree', () => {
    const tree: ElementorNode[] = [
      { id: 'a', elType: 'container', elements: [{ id: 'b', elType: 'widget', widgetType: 'wd_title' }] },
    ];
    expect(JSON.parse(encodeElementorData(tree))).toEqual(tree);
  });
});
