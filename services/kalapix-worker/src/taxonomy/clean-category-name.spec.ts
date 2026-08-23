import { cleanCategoryName } from './clean-category-name';

/**
 * Golden test برای clean_category_name() — چون category_tree هنوز در دیتابیس
 * اطلس مهاجرت نشده (دسته‌بندی در کالاپیکس پایتون هنوز در حال توسعه است، طبق
 * ROADMAP.md «نکته‌های جاری»)، هیچ raw_title واقعی برای مقایسه‌ی مستقیم با
 * خروجی پایتون در دسترس نیست. این مجموعه از عنوان‌های نمونه‌ی WecoBox (همان
 * الگویی که تابع برایش نوشته شده — پیشوند «خرید»، پسوند تبلیغاتی «بهترین
 * قیمت»/«ارسال رایگان»، ایموجی تزئینی) دنبال شده و با ردیابی دستی الگوریتم
 * پایتون (کلمه‌به‌کلمه، همان لیست _FILLER_WORDS) صحت‌سنجی شده. وقتی
 * category_tree واقعاً مهاجرت کرد، این فایل باید با raw_titleهای واقعی و
 * name_faهای تولیدشده‌ی پایتون تکمیل/جایگزین شود.
 */
describe('cleanCategoryName', () => {
  it('strips a leading "خرید" filler and trailing promo phrase', () => {
    expect(cleanCategoryName('خرید قهوه ترک بهترین قیمت با ارسال رایگان')).toBe('قهوه ترک');
  });

  it('removes decorative emoji and stops at a promo word mid-title', () => {
    expect(cleanCategoryName('⭐ کفش مردانه چرم اصل - ارسال رایگان')).toBe('کفش مردانه چرم');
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
