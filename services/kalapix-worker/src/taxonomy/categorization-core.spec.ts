import { decodeLinkPath, originalUrlPath, resolveCategoryPath, SOURCE_SITES, PARDISMARKETS_CATEGORY_MAP } from './categorization-core';

describe('decodeLinkPath', () => {
  it('decodes a plain wecobox category link', () => {
    expect(decodeLinkPath('https://wecobox.com/product-category/snacks/nuts/')).toBe('snacks/nuts');
  });

  it('applies SLUG_OVERRIDES for the Persian household-appliances slug', () => {
    expect(decodeLinkPath('https://wecobox.com/product-category/لوازم-خانگی/', true)).toBe('household-appliances');
  });

  it('leaves the slug untouched when overrides are not requested', () => {
    expect(decodeLinkPath('https://wecobox.com/product-category/لوازم-خانگی/', false)).toBe('لوازم-خانگی');
  });
});

describe('originalUrlPath', () => {
  it('reverses SLUG_OVERRIDES back to the real wecobox slug', () => {
    expect(originalUrlPath('household-appliances')).toBe('لوازم-خانگی');
  });

  it('leaves already-English paths untouched', () => {
    expect(originalUrlPath('snacks/nuts')).toBe('snacks/nuts');
  });
});

describe('resolveCategoryPath', () => {
  const wecobox = SOURCE_SITES.find((s) => s.name === 'wecobox')!;
  const pardismarkets = SOURCE_SITES.find((s) => s.name === 'pardismarkets')!;

  it('picks the deepest category link for wecobox', () => {
    const result = resolveCategoryPath(wecobox, [
      { name: 'خوراکی', link: 'https://wecobox.com/product-category/basic-goods-and-groceries/' },
      { name: 'برنج', link: 'https://wecobox.com/product-category/basic-goods-and-groceries/rice/' },
    ]);
    expect(result.categoryPath).toBe('basic-goods-and-groceries/rice');
    expect(result.rawCategory).toBe('برنج');
  });

  it('maps a pardismarkets category via PARDISMARKETS_CATEGORY_MAP by first segment', () => {
    const result = resolveCategoryPath(pardismarkets, [
      { name: 'آجیل و خشکبار', link: 'https://pardismarkets.ir/product-category/آجیل/مخلوط/' },
    ]);
    expect(result.categoryPath).toBe(PARDISMARKETS_CATEGORY_MAP['آجیل']);
  });

  it('returns an empty categoryPath when no category segment is mappable', () => {
    const result = resolveCategoryPath(pardismarkets, [
      { name: 'خرید سر ماه', link: 'https://pardismarkets.ir/product-category/خرید-سر-ماه/' },
    ]);
    expect(result.categoryPath).toBe('');
    expect(result.rawCategory).toBe('خرید سر ماه');
  });

  it('returns empty for no categories at all', () => {
    expect(resolveCategoryPath(wecobox, [])).toEqual({ categoryPath: '', rawCategory: '' });
  });
});

// cleanCategoryName has its own spec at ./clean-category-name.spec.ts
// (now backed by real migrated raw_title data — see that file).
