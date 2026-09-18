import { extractShopifyImages, findProductByBarcode, type ShopifyProduct } from './shopify-core';

describe('findProductByBarcode', () => {
  const products: ShopifyProduct[] = [
    { handle: 'a', variants: [{ id: 1, barcode: '111' }] },
    { handle: 'b', variants: [{ id: 2, barcode: '222' }, { id: 3, barcode: '333' }] },
    { handle: 'c', variants: [{ id: 4, barcode: null }] },
  ];

  it('finds the product whose variant barcode matches exactly', () => {
    expect(findProductByBarcode(products, '333')?.handle).toBe('b');
  });

  it('returns null when no variant matches', () => {
    expect(findProductByBarcode(products, '999')).toBeNull();
  });

  it('does not match against a null/missing barcode', () => {
    expect(findProductByBarcode(products, 'null')).toBeNull();
  });
});

describe('extractShopifyImages', () => {
  it('builds the product url from the handle and filters invalid images', () => {
    const product: ShopifyProduct = {
      handle: 'my-product',
      images: [{ src: 'https://cdn.shop.com/logo.jpg' }, { src: 'https://cdn.shop.com/photo-500x500.jpg' }],
    };
    const results = extractShopifyImages(product, 'shop.com');
    expect(results).toEqual([{ url: 'https://cdn.shop.com/photo-500x500.jpg', productUrl: 'https://shop.com/products/my-product', source: 'shop.com' }]);
  });

  it('dedups repeated image src values', () => {
    const product: ShopifyProduct = {
      handle: 'p',
      images: [{ src: 'https://cdn.shop.com/a-500x500.jpg' }, { src: 'https://cdn.shop.com/a-500x500.jpg' }],
    };
    expect(extractShopifyImages(product, 'shop.com')).toHaveLength(1);
  });
});
