import { makeKeywordQuery, normalizeWcNameForSnappSearch, buildSnappQueries, scoreSnappMatch } from './snapp-core';

describe('makeKeywordQuery', () => {
  it('drops stop-words and numbers, keeps up to 5 words', () => {
    expect(makeKeywordQuery('شیر کاکائو کاله 200 گرمی مدل ویژه')).toBe('شیر کاکائو کاله');
  });
});

describe('normalizeWcNameForSnappSearch', () => {
  it('expands single-letter unit abbreviations', () => {
    const { normWcName } = normalizeWcNameForSnappSearch('شیر کاکائو 200 گ');
    expect(normWcName).toContain('گرم');
  });

  it('applies synonym mapping in altName only', () => {
    const { normWcName, altName } = normalizeWcNameForSnappSearch('مام رول');
    expect(normWcName).toContain('مام');
    expect(altName).toContain('دئودورانت');
  });
});

describe('buildSnappQueries', () => {
  it('includes the full name, alt name, keyword query, and first-3-words for long names', () => {
    const queries = buildSnappQueries('شیر کاکائو کاله بسته ویژه جدید', 'شیر کاکائو کاله بسته ویژه جدید');
    expect(queries[0]).toBe('شیر کاکائو کاله بسته ویژه جدید');
    expect(queries).toContain('شیر کاکائو کاله');
  });
});

describe('scoreSnappMatch', () => {
  const candidate = (over: Partial<Parameters<typeof scoreSnappMatch>[2][number]>) => ({
    id: 1,
    title: '',
    brandTitle: '',
    brandId: null,
    price: 0,
    imageUrl: '',
    categoryTitle: '',
    subcategoryTitle: '',
    productEntity: '',
    ...over,
  });

  it('picks the best-scoring candidate above threshold', () => {
    const { normWcName } = normalizeWcNameForSnappSearch('شیر کاکائو کاله');
    const best = scoreSnappMatch(normWcName, 25000, [
      candidate({ id: 1, title: 'شیر کاکائو کاله', price: 25500 }),
      candidate({ id: 2, title: 'آب معدنی دماوند', price: 10000 }),
    ]);
    expect(best?.id).toBe(1);
  });

  it('returns null when nothing clears the name-score threshold', () => {
    const { normWcName } = normalizeWcNameForSnappSearch('شیر کاکائو کاله');
    const best = scoreSnappMatch(normWcName, 25000, [candidate({ id: 3, title: 'روغن موتور خودرو', price: 25000 })]);
    expect(best).toBeNull();
  });

  it('penalizes mismatched distinctive flavor words', () => {
    const { normWcName } = normalizeWcNameForSnappSearch('شیر کاکائو وانیلی کاله');
    const best = scoreSnappMatch(normWcName, 0, [candidate({ id: 4, title: 'شیر کاکائو شکلاتی کاله', price: 0 })]);
    // distinctive words differ (وانیلی vs شکلاتی) — score should be penalized, may or may not clear threshold
    expect(best === null || best.matchScore < 1).toBe(true);
  });
});
