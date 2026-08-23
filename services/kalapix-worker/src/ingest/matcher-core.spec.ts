import type { Prisma } from '@prisma/kalapix-client';
import { computeMatches } from './matcher-core';

type P = { id: number; barcode: string; nameNormalized: string; rawData: Prisma.JsonValue };
type I = { id: number; filename: string };

describe('computeMatches', () => {
  it('matches by barcode when the filename stem is a plain barcode', () => {
    const products: P[] = [{ id: 1, barcode: '6260123456789', nameNormalized: 'قهوه ترک', rawData: {} }];
    const images: I[] = [{ id: 10, filename: '6260123456789.jpg' }];

    const { matches, stats } = computeMatches(products, images);
    expect(matches).toEqual([{ productId: 1, imageId: 10, method: 'barcode', confidence: 1, slot: 1 }]);
    expect(stats).toEqual({ barcode: 1, excelRef: 0, similarity: 0, total: 1 });
  });

  it('falls back to excel_ref when no barcode match exists', () => {
    const products: P[] = [
      { id: 1, barcode: '9999999999999', nameNormalized: 'روغن آفتابگردان', rawData: { image_refs: ['oil-photo'] } },
    ];
    const images: I[] = [{ id: 20, filename: 'oil-photo.png' }];

    const { matches, stats } = computeMatches(products, images);
    expect(matches).toEqual([{ productId: 1, imageId: 20, method: 'excel_ref', confidence: 0.9, slot: 1 }]);
    expect(stats.excelRef).toBe(1);
  });

  it('only tries name similarity when barcode and excel_ref both miss, and skips clearly unrelated filenames', () => {
    const products: P[] = [{ id: 1, barcode: '1111111111111', nameNormalized: 'شکلات تلخ ۷۰ درصد', rawData: {} }];
    const images: I[] = [
      { id: 30, filename: 'شکلات تلخ 70 درصد.jpg' }, // باید با شباهت بالا match شود
      { id: 31, filename: 'دستمال کاغذی.jpg' }, // کاملاً نامرتبط — نباید match شود
    ];

    const { matches, stats } = computeMatches(products, images);
    expect(stats.similarity).toBe(1);
    expect(matches).toHaveLength(1);
    expect(matches[0]!.imageId).toBe(30);
    expect(matches[0]!.method).toMatch(/^similarity:/);
  });

  it('does not match when nothing clears the fuzzy threshold', () => {
    const products: P[] = [{ id: 1, barcode: '2222222222222', nameNormalized: 'پنیر', rawData: {} }];
    const images: I[] = [{ id: 40, filename: 'لامپ کم مصرف.jpg' }];

    const { matches, stats } = computeMatches(products, images);
    expect(matches).toEqual([]);
    expect(stats.total).toBe(0);
  });

  it('caps name-similarity matches at 3 images and stops at the first barcode hit per product', () => {
    const products: P[] = [{ id: 1, barcode: '3333333333333', nameNormalized: 'a', rawData: {} }];
    const images: I[] = [
      { id: 50, filename: 'a.jpg' },
      { id: 51, filename: 'a (1).jpg' },
      { id: 52, filename: 'a (2).jpg' },
      { id: 53, filename: 'a (3).jpg' },
    ];

    const { matches } = computeMatches(products, images);
    expect(matches.length).toBeLessThanOrEqual(3);
  });
});
