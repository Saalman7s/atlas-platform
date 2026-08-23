import { normalizePersianText } from '@atlas/persian-text';

/** Pure name/price fuzzy-matching logic ported from snapp_fetcher.py's `search_and_match`. */

export type SnappSearchResult = {
  id: number;
  title: string;
  brandTitle: string;
  brandId: number | null;
  price: number;
  imageUrl: string;
  categoryTitle: string;
  subcategoryTitle: string;
  productEntity: string;
};

export type SnappScoredMatch = SnappSearchResult & { matchScore: number };

// NOTE: JS regex `\b` is ASCII-only — it does not treat Persian letters as
// word characters (unlike Python's Unicode-aware `re` module, which is what
// these patterns were ported from). Using `\b` here would silently never
// match any Persian text. `(?:^|\s)`/`(?=\s|$)` stand in for word
// boundaries around whitespace-delimited Persian "words" instead.
const ABBREVIATION_EXPANSIONS: [RegExp, string][] = [
  [/(\s+)گ(?=\s|$)/g, '$1گرم'],
  [/(\s+)ع(?=\s|$)/g, '$1عددی'],
  [/(\s+)م(?=\s|$)/g, '$1میلی لیتر'],
  [/(\s+)ک(?=\s|$)/g, '$1کیلوگرم'],
  [/(\s+)ل(?=\s|$)/g, '$1لیتر'],
];

const SYNONYMS: [RegExp, string][] = [
  [/(?:^|(?<=\s))مام(?=\s|$)/g, 'دئودورانت'],
  [/(?:^|(?<=\s))خوشبوکننده(?=\s|$)/g, 'اسپری خوشبوکننده'],
  [/(?:^|(?<=\s))سین(?=\s|$)/g, 'خمیر دندان'],
  [/(?:^|(?<=\s))اسپرید(?=\s|$)/g, 'مارگارین'],
  [/(?:^|(?<=\s))لیف(?=\s|$)/g, 'لیف حمام'],
  [/(?:^|(?<=\s))دئودورانت رول(?=\s|$)/g, 'رول دئودورانت'],
  [/(?:^|(?<=\s))او دو تویلت(?=\s|$)/g, 'ادکلن'],
  [/(?:^|(?<=\s))چيپس(?=\s|$)/g, 'چیپس'],
];

const STOP_WORDS = new Set([
  'با', 'بدون', 'برای', 'و', 'در', 'از', 'به', 'که', 'این',
  'مدل', 'نوع', 'سری', 'بسته', 'جعبه', 'عدد', 'عددی',
  'میل', 'میلی', 'لیتر', 'گرم', 'گرمی', 'کیلو', 'کیلوگرم',
  'ساده', 'کلاسیک', 'اصلی', 'ویژه', 'جدید', 'مخصوص',
]);

const DISTINCTIVE_WORDS = new Set([
  'سبو', 'بادمجان', 'لوتوس', 'فندق', 'انبه', 'توت', 'زردآلو',
  'شکلات', 'شکلاتی', 'وانیل', 'وانیلی', 'قهوه', 'زعفران', 'زعفرانی',
  'کارامل', 'نعنا', 'نعنایی', 'ارده', 'خرما', 'پسته', 'بادام',
  'توتفرنگی', 'پرتقال', 'لیمو', 'هلو', 'گیلاس',
]);

/** Port of `_make_keyword_query` — strips stop-words/numbers to build a tighter search query. */
export function makeKeywordQuery(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const key = words.filter((w) => w.length > 1 && !STOP_WORDS.has(w));
  const noNum = key.filter((w) => !/^\d+$/.test(w));
  return (noNum.length ? noNum : key).slice(0, 5).join(' ');
}

/** Port of the WC-name normalization + synonym mapping at the top of `search_and_match`. */
export function normalizeWcNameForSnappSearch(wcName: string): { normWcName: string; altName: string } {
  let normWcName = normalizePersianText(wcName).toLowerCase();
  for (const [pattern, replacement] of ABBREVIATION_EXPANSIONS) normWcName = normWcName.replace(pattern, replacement);
  normWcName = normWcName.replace(/(?:^|(?<=\s))مدل(?=\s|$)\s*\S+/g, '').trim();

  let altName = normWcName;
  for (const [pattern, replacement] of SYNONYMS) altName = altName.replace(pattern, replacement);

  return { normWcName, altName };
}

/** Port of the `queries_to_try` construction in `search_and_match`. */
export function buildSnappQueries(normWcName: string, altName: string): string[] {
  const queries = [normWcName];
  const kwQuery = makeKeywordQuery(normWcName);
  if (kwQuery && kwQuery !== normWcName) queries.push(kwQuery);
  if (altName !== normWcName && !queries.includes(altName)) queries.splice(1, 0, altName);

  const words = normWcName.split(/\s+/).filter(Boolean);
  const firstWords = words.slice(0, 3).join(' ');
  if (words.length > 3 && !queries.includes(firstWords)) queries.push(firstWords);

  return queries;
}

/**
 * Port of the scoring loop in `search_and_match` — pure given the already
 * fetched/deduplicated candidate list. `wcName` must already be
 * normalized+lowercased (`normalizeWcNameForSnappSearch(...).normWcName`).
 */
export function scoreSnappMatch(normWcName: string, wcPrice: number, candidates: SnappSearchResult[]): SnappScoredMatch | null {
  const qWords = new Set(normWcName.split(/\s+/).filter((w) => w.length > 2));
  const wcDist = new Set([...qWords].filter((w) => DISTINCTIVE_WORDS.has(w)));

  let best: SnappScoredMatch | null = null;
  let bestScore = 0;

  for (const p of candidates) {
    const normTitle = normalizePersianText(p.title).toLowerCase();
    const tWords = new Set(normTitle.split(/\s+/).filter((w) => w.length > 2));
    const union = new Set([...qWords, ...tWords]);
    if (union.size === 0) continue;

    const intersection = new Set([...qWords].filter((w) => tWords.has(w)));
    let nameScore = intersection.size / union.size;

    if (qWords.size && tWords.size) {
      const containment = Math.max(
        qWords.size ? intersection.size / qWords.size : 0,
        tWords.size ? intersection.size / tWords.size : 0,
      );
      if (containment >= 0.8) nameScore = Math.max(nameScore, containment * 0.85);
    }

    const snpDist = new Set([...tWords].filter((w) => DISTINCTIVE_WORDS.has(w)));
    if (wcDist.size && snpDist.size && ![...wcDist].some((w) => snpDist.has(w))) {
      nameScore *= 0.7;
      if (nameScore < 0.45) continue;
    }

    let priceScore = 0;
    if (wcPrice > 0 && p.price > 0) {
      const diff = Math.abs(wcPrice - p.price) / p.price;
      if (diff <= 0.08) priceScore = 1.0;
      else if (diff <= 0.15) priceScore = 0.8;
      else if (diff <= 0.25) priceScore = 0.5;
      else if (diff <= 0.4) priceScore = 0.25;
    } else {
      priceScore = 0.4;
    }

    if (nameScore < 0.25) continue;
    if (nameScore <= 0.35 && priceScore < 0.5) continue;

    let score = nameScore * 0.55 + priceScore * 0.45;
    if (nameScore >= 0.6 && priceScore >= 0.8) score = Math.min(score * 1.1, 1.0);

    const threshold = p.price === 0 ? 0.5 : 0.45;
    if (score > bestScore && score >= threshold) {
      bestScore = score;
      best = { ...p, matchScore: Math.round(score * 1000) / 1000 };
    }
  }

  return best;
}
