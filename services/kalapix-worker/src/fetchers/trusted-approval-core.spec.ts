import { BARCODE_EXACT_SOURCE_TYPES, NON_EXACT_SOURCE_TYPES, isBarcodeExactSource } from './trusted-approval-core';

describe('isBarcodeExactSource', () => {
  it('accepts only sources that match on an exact sku/barcode', () => {
    for (const source of BARCODE_EXACT_SOURCE_TYPES) {
      expect(isBarcodeExactSource(source)).toBe(true);
    }
  });

  /**
   * رگرسیون دادهٔ واقعی: در مجموعهٔ کاندیداهای pending میزبانی‌شده روی دو
   * دامنهٔ `trusted`، منابع غیردقیق یک URL را بین چند بارکد متفاوت به اشتراک
   * گذاشته بودند (۱۱ مورد `google_algo`، ۹ مورد `iranian`) — یعنی تصویر
   * اشتباه به بارکد چسبیده بود. منابع دقیق صفر مورد داشتند.
   */
  it('rejects image-similarity and marketplace sources even when hosted on a trusted domain', () => {
    for (const source of NON_EXACT_SOURCE_TYPES) {
      expect(isBarcodeExactSource(source)).toBe(false);
    }
  });

  it('rejects an unknown source rather than defaulting to trust', () => {
    expect(isBarcodeExactSource('some_future_source')).toBe(false);
    expect(isBarcodeExactSource('')).toBe(false);
  });

  it('keeps the two lists disjoint', () => {
    for (const source of NON_EXACT_SOURCE_TYPES) {
      expect(BARCODE_EXACT_SOURCE_TYPES as readonly string[]).not.toContain(source);
    }
  });
});
