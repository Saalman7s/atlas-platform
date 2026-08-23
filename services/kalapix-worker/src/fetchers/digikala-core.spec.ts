import { isDigikalaProductUrl, findImagesInNextData, extractImagesFromHtml } from './digikala-core';

describe('isDigikalaProductUrl', () => {
  it('accepts product/dkp links, rejects search/category pages', () => {
    expect(isDigikalaProductUrl('https://www.digikala.com/product/dkp-123/x')).toBe(true);
    expect(isDigikalaProductUrl('https://www.digikala.com/search/?q=x')).toBe(false);
    expect(isDigikalaProductUrl('https://www.digikala.com/category-mobile/')).toBe(false);
    expect(isDigikalaProductUrl('https://other.com/product/1')).toBe(false);
  });
});

describe('findImagesInNextData', () => {
  it('recursively collects digikala-products image urls, stripping query strings', () => {
    const data = {
      props: {
        images: [{ url: 'https://dkstatics-public.digikala.com/digikala-products/abc.jpg?x=1' }, { src: 'https://other.com/x.jpg' }],
      },
    };
    expect(findImagesInNextData(data)).toEqual(['https://dkstatics-public.digikala.com/digikala-products/abc.jpg']);
  });
});

describe('extractImagesFromHtml', () => {
  it('regex-extracts digikala product image urls as a fallback', () => {
    const html = '<img src="https://dkstatics-public.digikala.com/digikala-products/xyz123.webp">';
    expect(extractImagesFromHtml(html)).toEqual(['https://dkstatics-public.digikala.com/digikala-products/xyz123.webp']);
  });
});
