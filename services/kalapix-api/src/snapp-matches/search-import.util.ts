import { normalizePersianText } from '@atlas/persian-text';

/** Pure helpers ported from snapp_fetcher.py's `_extract_size`/`_fuzzy_match_name`, used by `search-import`. */

export type StoreProductNameRow = { barcode: string; name: string; livePrice: number };

/** Extracts a size/weight in grams (or ml) from a Persian product title. Port of `_extract_size`. */
export function extractSize(text: string): number | null {
  const t = text.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک');
  const patterns: [RegExp, number][] = [
    [/(\d+(?:\.\d+)?)\s*لیتر(?!ی)/, 1000],
    [/(\d+(?:\.\d+)?)\s*میلی\s*لیتر/, 1],
    [/(\d+(?:\.\d+)?)\s*کیلو(?:گرم)?/, 1000],
    [/(\d+(?:\.\d+)?)\s*گرم(?!ی)/, 1],
  ];
  for (const [pattern, multiplier] of patterns) {
    const m = t.match(pattern);
    if (m) return Number(m[1]) * multiplier;
  }
  return null;
}

/** Port of `_fuzzy_match_name` — matches a Snapp search-result title against known store-product names by name+price+size. */
export function fuzzyMatchName(snappTitle: string, productNames: StoreProductNameRow[], snappPrice = 0): { barcode: string | null; score: number } {
  const normTitle = normalizePersianText(snappTitle).toLowerCase();
  const titleWords = new Set(normTitle.split(/\s+/).filter((w) => w.length > 2));
  const snappSize = extractSize(normTitle);

  if (titleWords.size === 0) return { barcode: null, score: 0 };

  let bestBarcode: string | null = null;
  let bestScore = 0;

  for (const row of productNames) {
    if (!row.name) continue;
    const normName = normalizePersianText(row.name).toLowerCase();
    const nameWords = new Set(normName.split(/\s+/).filter((w) => w.length > 2));
    if (nameWords.size === 0) continue;

    const intersection = new Set([...titleWords].filter((w) => nameWords.has(w)));
    const union = new Set([...titleWords, ...nameWords]);
    let nameScore = union.size ? intersection.size / union.size : 0;

    const containment = Math.max(
      titleWords.size ? intersection.size / titleWords.size : 0,
      nameWords.size ? intersection.size / nameWords.size : 0,
    );
    if (containment >= 0.8) nameScore = Math.max(nameScore, containment * 0.85);

    let priceScore = 0;
    const wcPrice = row.livePrice || 0;
    if (snappPrice > 0 && wcPrice > 0) {
      const diff = Math.abs(wcPrice - snappPrice) / snappPrice;
      if (diff <= 0.05) priceScore = 1.0;
      else if (diff <= 0.1) priceScore = 0.9;
      else if (diff <= 0.2) priceScore = 0.7;
      else if (diff <= 0.3) priceScore = 0.4;
      else if (diff <= 0.4) priceScore = 0.2;
    }

    let sizeScore = 0;
    const wcSize = extractSize(normName);
    if (snappSize && wcSize) {
      const sizeDiff = Math.abs(wcSize - snappSize) / snappSize;
      if (sizeDiff <= 0.05) sizeScore = 1.0;
      else if (sizeDiff <= 0.15) sizeScore = 0.6;
    }

    let combined: number;
    if (nameScore < 0.15) {
      combined = nameScore * 0.2;
    } else if (!snappPrice || !wcPrice) {
      combined = nameScore * 0.7 + sizeScore * 0.3;
    } else {
      combined = nameScore * 0.35 + priceScore * 0.5 + sizeScore * 0.15;
      if (priceScore >= 0.9 && sizeScore >= 0.6) combined = Math.min(combined * 1.25, 1.0);
    }

    if (combined > bestScore) {
      bestScore = combined;
      bestBarcode = row.barcode;
    }
  }

  return { barcode: bestBarcode, score: bestScore };
}

export type SnappSearchImportItem = { id: number; title: string; images?: { main: string }[]; min_price?: number };

/** Extracts the result-item array from any of the JSON shapes Python's `process_search_json` accepted. */
export function extractSnappSearchResults(payload: unknown): SnappSearchImportItem[] {
  if (Array.isArray(payload)) return payload as SnappSearchImportItem[];
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const data = obj['data'] as Record<string, unknown> | undefined;
    if (data && Array.isArray(data['result'])) return data['result'] as SnappSearchImportItem[];
    if (Array.isArray(obj['result'])) return obj['result'] as SnappSearchImportItem[];
  }
  return [];
}
