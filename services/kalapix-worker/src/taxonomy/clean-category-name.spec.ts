import { cleanCategoryName } from './clean-category-name';

/**
 * Golden test for clean_category_name() — now backed by real raw_title
 * values migrated from the Python category_tree table (taxonomy_terms,
 * kind='category'), not hand-written fixtures. Superseded the earlier
 * synthetic-only version once category_tree was actually migrated to
 * Postgres, per this file's own prior note.
 */
describe('cleanCategoryName', () => {
  const realCases: [string, string][] = [
    ['انواع نان', 'نان'],
    ['انواع سس', 'سس'],
    ['ساندویچ آماده تنوع بالا😋 ارسال سریع ویکوباکس هایپرمی', 'ساندویچ آماده'],
    ['برنج ایرانی شمال و جنوب ⭐️بهترین قیمت⭐️ ارسال سریع', 'برنج ایرانی شمال و جنوب'],
    ['شامپو بدن ⭐️بهترین قیمت⭐️ همه برندها✔️ ویکوباکس هایپرمی', 'شامپو بدن'],
    ['خرید قهوه دمی مدلهای مختلف طعم بی نظیر', 'قهوه دمی'],
    ['خرید قهوه کلاسیک بهترین برندها با طعم بی نظیر', 'قهوه کلاسیک'],
    ['روغن جامد تنوع فراوان قیمت مناسب و ارسال سریع', 'روغن جامد'],
    ['روغن حیوانی اصل و با کیفیت بهترین قیمت ارسال سریع', 'روغن حیوانی'],
    ['کرم ضد آفتاب ایرانی و خارجی برای انواع پوست SPF مختلف', 'کرم ضد آفتاب ایرانی و خارجی'],
    ['کپسول قهوه مدلهای متنوع بهترین قیمت ارسال سریع', 'کپسول قهوه'],
    ['قرص ماشین ظرفشویی اورجینال و با کیفیت قیمت مناسب', 'قرص ماشین ظرفشویی'],
    ['ماسک مو ایرانی و خارجی بهترین قیمت ارسال سریع', 'ماسک مو ایرانی و خارجی'],
    ['سرکه قرمز ⭐️بهترین قیمت⭐️ همه برندها ویکوباکس هایپرمی', 'سرکه قرمز'],
    ['پوشک بچه سایز 5 بهترین برندها در مدلهای مختلف و تعداد مختلف', 'پوشک بچه سایز 5'],
    ['پوشک بچه سایز 1 ⭐️بهترین قیمت⭐️ همه برندها', 'پوشک بچه سایز 1'],
    ['پوشک بچه سایز 2 ⭐️بهترین قیمت⭐️ همه برندها ارسال سریع', 'پوشک بچه سایز 2'],
    ['خرید قهوه ترک بسته بندی متنوع و با طعم بی نظیر', 'قهوه ترک'],
    ['قهوه فوری مدلهای متنوع قیمت مناسب ارسال سریع', 'قهوه فوری'],
    ['دستمال توالت ⭐️بهترین قیمت⭐️ ارسال ویکوباکس هایپرمی', 'دستمال توالت'],
  ];

  it.each(realCases)('cleans %p to %p', (raw, expected) => {
    expect(cleanCategoryName(raw)).toBe(expected);
  });

  it('leaves a clean title with no filler words untouched', () => {
    expect(cleanCategoryName('لبنیات و بستنی')).toBe('لبنیات و بستنی');
  });

  it('falls back to the trimmed raw title when everything is filler', () => {
    expect(cleanCategoryName('خرید')).toBe('خرید');
  });

  it('returns the input unchanged for falsy/empty raw titles', () => {
    expect(cleanCategoryName('')).toBe('');
  });

  it('normalizes irregular whitespace between kept words to single spaces', () => {
    expect(cleanCategoryName('میوه   و   سبزیجات تازه بهترین کیفیت')).toBe('میوه و سبزیجات تازه');
  });

  it('strips leading/trailing punctuation and dashes after trimming', () => {
    expect(cleanCategoryName('- چای و دمنوش - بهترین برندها')).toBe('چای و دمنوش');
  });
});
