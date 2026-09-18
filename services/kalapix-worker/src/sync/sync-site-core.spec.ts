import { selectStoreProductsToSync } from './sync-site-core';

describe('selectStoreProductsToSync', () => {
  describe('without requestedIds (full-site fan-out)', () => {
    it('includes products with no sync_status at all', () => {
      const result = selectStoreProductsToSync([1, 2, 3], new Map());
      expect(result).toEqual({ toEnqueue: [1, 2, 3], skipped: 0 });
    });

    it('includes products whose status needs sync (pending/outdated/failed/timeout)', () => {
      const statusByProduct = new Map([
        [1, 'pending'],
        [2, 'outdated'],
        [3, 'failed'],
        [4, 'timeout'],
      ]);
      const result = selectStoreProductsToSync([1, 2, 3, 4], statusByProduct);
      expect(result).toEqual({ toEnqueue: [1, 2, 3, 4], skipped: 0 });
    });

    it('skips products whose status does not need sync (uploaded/has_image/not_in_wc)', () => {
      const statusByProduct = new Map([
        [1, 'uploaded'],
        [2, 'has_image'],
        [3, 'not_in_wc'],
        [4, 'pending'],
      ]);
      const result = selectStoreProductsToSync([1, 2, 3, 4], statusByProduct);
      expect(result).toEqual({ toEnqueue: [4], skipped: 3 });
    });

    it("skips products marked 'no_image' — a confirmed absence, not a retryable failure", () => {
      const statusByProduct = new Map([
        [1, 'no_image'],
        [2, 'pending'],
      ]);
      const result = selectStoreProductsToSync([1, 2], statusByProduct);
      expect(result).toEqual({ toEnqueue: [2], skipped: 1 });
    });
  });

  describe('with requestedIds (targeted sync)', () => {
    it('uses requestedIds verbatim, ignoring status entirely', () => {
      const statusByProduct = new Map([
        [1, 'uploaded'],
        [2, 'has_image'],
      ]);
      const result = selectStoreProductsToSync([1, 2, 3, 4], statusByProduct, [1, 2]);
      expect(result).toEqual({ toEnqueue: [1, 2], skipped: 0 });
    });

    it('ignores the full storeProductIds list entirely — only requestedIds matter', () => {
      const result = selectStoreProductsToSync([], new Map(), [5, 6, 7]);
      expect(result).toEqual({ toEnqueue: [5, 6, 7], skipped: 0 });
    });

    it('falls back to full-site selection when requestedIds is an empty array', () => {
      const result = selectStoreProductsToSync([1, 2], new Map(), []);
      expect(result).toEqual({ toEnqueue: [1, 2], skipped: 0 });
    });
  });
});
