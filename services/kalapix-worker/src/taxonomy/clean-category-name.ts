// کلمات تبلیغاتی/توصیفی رایج در عنوان صفحه‌ی دسته‌ها — پورت مستقیم _FILLER_WORDS
// از category_tree.py. اسم دسته باید در اولین برخورد با یکی از این‌ها قطع شود.
const FILLER_WORDS = new Set([
  'بهترین', 'مختلف', 'متنوع', 'تنوع', 'طعم', 'کیفیت', 'برند', 'برندها',
  'برندهای', 'قیمت', 'ارسال', 'خرید', 'انواع', 'ویکوباکس', 'هایپرمی',
  'نظیر', 'تاریخ', 'انقضای', 'انقضا', 'طولانی', 'بالا', 'رایگان', 'اصل',
  'اورجینال', 'ویژه', 'جدید', 'درجه', 'دانه', 'خوشپخت', 'خوش', 'پرفروش',
  'گارانتی', 'اصالت', 'تخفیف', 'SPF', 'بسته', 'بندی', 'تعداد', 'مدلهای',
  'مدل‌های', 'پوشش', 'آنلاین', 'اینترنتی', 'برای',
]);

// نمادها/ایموجی‌هایی که باید حذف شوند — پورت مستقیم _EMOJI_RE از category_tree.py
const EMOJI_RE =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{1F1E6}-\u{1F1FF}\u{FE00}-\u{FE0F}\u{200D}]+/gu;

function bare(word: string): string {
  return word.replace(/^[،,.!:؛()[\]]+|[،,.!:؛()[\]]+$/g, '');
}

/**
 * پورت دقیق clean_category_name() از category_tree.py: حذف ایموجی، حذف
 * کلمات پرکننده‌ی ابتدایی («خرید ...»)، و قطع در اولین کلمه‌ی تبلیغاتی بعد
 * از شروع اسم واقعی دسته. تنها بخش پورت‌شده از category_tree.py در فاز ۶ —
 * بقیه‌ی رفتارها (اسکرپ sitemap ووکوباکس، sync به ووکامرس، OXYGEN_CATEGORY_MAP)
 * طبق MIGRATION_PLAN.md §5.2 به فازهای ۵ و ۷ تعلق دارند، نه اینجا.
 */
export function cleanCategoryName(raw: string): string {
  if (!raw) return raw;

  const name = raw.replace(EMOJI_RE, '').trim();
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length === 0) return raw.trim();

  let start = 0;
  while (start < words.length && FILLER_WORDS.has(bare(words[start]!))) start++;
  const remaining = words.slice(start);
  if (remaining.length === 0) return raw.trim();

  const kept = [remaining[0]!];
  for (const w of remaining.slice(1)) {
    if (FILLER_WORDS.has(bare(w))) break;
    kept.push(w);
  }

  let result = kept.join(' ');
  result = result.replace(/^[\s\-–—.،,!:؛]+|[\s\-–—.،,!:؛]+$/g, '');
  result = result.replace(/\s{2,}/g, ' ').trim();

  return result || raw.trim();
}
