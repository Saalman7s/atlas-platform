import { scoreNamePairs, validateDomainNames, type NamePair } from './domain-validation-core';

/** جفت نامی که قطعاً یک محصول است (همان شکلی که در دادهٔ واقعی دیده شد). */
const realMatches: NamePair[] = [
  { barcode: '6260002416016', shopName: 'جو پوست کنده گلها 300 گرم', ourName: 'جو پوست کنده 300 گرمي گلها' },
  { barcode: '6262477912093', shopName: 'تخمه آفتابگردان لیمویی مزمز', ourName: 'تخمه آفتابگردان ليمويي مزمز' },
  { barcode: '6260002900126', shopName: 'چیپس فلفلی مزمز', ourName: 'چيپس فلفلي مزمز' },
  { barcode: '6260141400273', shopName: 'پیاز سرخ شده 250g سایز نگینی پاکر', ourName: 'پاکر-پياز سرخ شده نگيني250' },
  { barcode: '6260002410137', shopName: 'آرد سوخاری300g جعبه ای گلها', ourName: 'گلها-آرد سوخاري300گرم' },
];

/** جفت نامی که فقط از برخورد تصادفی کد داخلی می‌آید — هیچ ربطی به هم ندارند. */
const randomCollisions: NamePair[] = [
  { barcode: '1', shopName: 'کابل شارژ تایپ سی', ourName: 'ماست موسير کاله' },
  { barcode: '2', shopName: 'روغن موتور 5W30', ourName: 'بيسکويت کرمدار پرتقال' },
  { barcode: '3', shopName: 'لامپ ال ای دی 9 وات', ourName: 'تن ماهي رژيمي' },
  { barcode: '4', shopName: 'پیچ گوشتی دوسو', ourName: 'نوشيدني ليموناد' },
  { barcode: '5', shopName: 'فیلتر هوای پراید', ourName: 'پنير سفيد ايراني' },
];

function repeat(pairs: NamePair[], times: number): NamePair[] {
  return Array.from({ length: times }, (_, i) => pairs.map((p) => ({ ...p, barcode: `${p.barcode}-${i}` }))).flat();
}

describe('scoreNamePairs', () => {
  it('scores genuinely matching product names above the default threshold', () => {
    for (const score of scoreNamePairs(realMatches)) {
      expect(score).toBeGreaterThanOrEqual(0.35);
    }
  });

  it('scores unrelated product names below the default threshold', () => {
    for (const score of scoreNamePairs(randomCollisions)) {
      expect(score).toBeLessThan(0.35);
    }
  });

  it('drops pairs where either side has no name instead of scoring them zero', () => {
    const pairs: NamePair[] = [
      { barcode: '1', shopName: '', ourName: 'چيپس فلفلي مزمز' },
      { barcode: '2', shopName: 'چیپس فلفلی مزمز', ourName: '   ' },
      { barcode: '3', shopName: 'چیپس فلفلی مزمز', ourName: 'چيپس فلفلي مزمز' },
    ];
    expect(scoreNamePairs(pairs)).toHaveLength(1);
  });
});

describe('validateDomainNames', () => {
  it('recommends promotion for a domain whose sku really is the EAN', () => {
    const result = validateDomainNames('good-shop.ir', repeat(realMatches, 4));
    expect(result.recommendation).toBe('promote');
    expect(result.agreeRate).toBe(1);
    expect(result.compared).toBe(20);
  });

  it('recommends rejection for a domain whose sku is an internal code that merely collides', () => {
    const result = validateDomainNames('internal-codes.ir', repeat(randomCollisions, 4));
    expect(result.recommendation).toBe('reject');
    expect(result.agreeRate).toBe(0);
  });

  it('asks for human review when the evidence is mixed', () => {
    const result = validateDomainNames('mixed.ir', [...repeat(realMatches, 2), ...repeat(randomCollisions, 2)]);
    expect(result.recommendation).toBe('review');
    expect(result.agreeRate).toBeCloseTo(0.5, 1);
  });

  it('refuses to judge a domain with too few comparable pairs', () => {
    const result = validateDomainNames('tiny.ir', realMatches);
    expect(result.recommendation).toBe('insufficient_data');
    expect(result.compared).toBe(5);
  });

  it('counts pairs skipped for a missing name separately from compared pairs', () => {
    const pairs = [...repeat(realMatches, 3), { barcode: 'x', shopName: '', ourName: 'something' }];
    const result = validateDomainNames('partial.ir', pairs);
    expect(result.compared).toBe(15);
    expect(result.skippedNoName).toBe(1);
  });

  /**
   * آستانه واقعاً اثر دارد — و این تست عدد واقعی‌اش را ثبت می‌کند: با آستانهٔ
   * ۰.۹۹ فقط جفت‌هایی عبور می‌کنند که بعد از `normalizePersianText` **عیناً**
   * یکی می‌شوند (تفاوتشان فقط ي/ی و ک/ك بوده). از همان ۵ جفت واقعی، ۲ تا
   * این‌طورند ⇒ نرخ توافق ۴۰٪. یعنی آستانهٔ خیلی سخت‌گیرانه، تطبیق‌های درستِ
   * «هم‌معنا ولی نه هم‌نویسه» را دور می‌اندازد — دقیقاً دلیلی که آستانهٔ
   * پیش‌فرض ۰.۳۵ است، نه چیزی نزدیک ۱.
   */
  it('honours caller-supplied thresholds so the script can recalibrate from data', () => {
    const strict = validateDomainNames('good-shop.ir', repeat(realMatches, 4), { threshold: 0.99, promoteRate: 0.8, rejectRate: 0.4 });
    expect(strict.agreeRate).toBeCloseTo(0.4, 2);
    expect(strict.recommendation).toBe('review');

    const lenient = validateDomainNames('good-shop.ir', repeat(realMatches, 4), { threshold: 0.35 });
    expect(lenient.recommendation).toBe('promote');
  });

  it('reports mean and median so a borderline domain can be inspected by hand', () => {
    const result = validateDomainNames('good-shop.ir', repeat(realMatches, 4));
    expect(result.meanScore).toBeGreaterThan(0);
    expect(result.medianScore).toBeGreaterThan(0);
  });
});
