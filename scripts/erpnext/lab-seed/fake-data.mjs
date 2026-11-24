// scripts/erpnext/lab-seed/fake-data.mjs
//
// Static pools of made-up Persian names/companies/places and generators for
// fake-but-plausible contact details. Nothing here is a real person, real
// company or real identifier — card requirement "هیچ داده‌ی شخصی واقعی".

export const FIRST_NAMES_MALE = [
  'علی', 'محمد', 'حسین', 'رضا', 'مهدی', 'امیر', 'سعید', 'کیوان', 'بهروز', 'فرهاد',
  'آرش', 'شاهین', 'داریوش', 'کامران', 'نیما', 'پویا', 'سینا', 'یاشار', 'بابک', 'حمید',
];
export const FIRST_NAMES_FEMALE = [
  'زهرا', 'فاطمه', 'مریم', 'سارا', 'نرگس', 'شیوا', 'لیلا', 'نگار', 'پریسا', 'مینا',
  'الهام', 'فرناز', 'سپیده', 'ترانه', 'آیدا', 'رویا', 'یگانه', 'هستی', 'شادی', 'دنیا',
];
export const LAST_NAMES = [
  'احمدی', 'محمدی', 'حسینی', 'رضایی', 'کریمی', 'نوری', 'صادقی', 'جعفری', 'موسوی',
  'قاسمی', 'رستمی', 'طاهری', 'یزدانی', 'عباسی', 'شریفی', 'فرهادی', 'امینی', 'بهرامی',
  'صالحی', 'کاظمی',
];

export const PROVINCE_CITIES = {
  'تهران': ['تهران', 'ری', 'شمیرانات'],
  'اصفهان': ['اصفهان', 'کاشان', 'نجف‌آباد'],
  'خراسان رضوی': ['مشهد', 'نیشابور', 'سبزوار'],
  'فارس': ['شیراز', 'مرودشت', 'کازرون'],
  'آذربایجان شرقی': ['تبریز', 'مرند'],
  'خوزستان': ['اهواز', 'آبادان'],
  'البرز': ['کرج', 'نظرآباد'],
  'گیلان': ['رشت', 'انزلی'],
  'مرکزی': ['اراک', 'ساوه'],
  'کرمان': ['کرمان', 'سیرجان'],
};
export const PROVINCES = Object.keys(PROVINCE_CITIES);

export const COMPANY_CORES = [
  'پارس', 'البرز', 'سهند', 'زاگرس', 'کارون', 'دماوند', 'آرمان', 'نوین', 'پویا',
  'ایساتیس', 'سپهر', 'رهاورد', 'آتیه', 'کیان', 'بهاران', 'تابان', 'مهرگان', 'ارغوان',
];
export const COMPANY_SUFFIXES = [
  'صنعت', 'تجارت', 'بازرگانی', 'گستر', 'تدارکات', 'فراگیر', 'توسعه', 'آذین',
];
export const COMPANY_FORMS = ['شرکت', 'گروه صنعتی', 'بازرگانی'];

export const INDUSTRIES = [
  'قطعات صنعتی', 'تجهیزات اداری', 'فناوری اطلاعات', 'ساخت‌وساز', 'خدمات حمل‌ونقل',
  'غذا و نوشیدنی', 'نساجی', 'پزشکی و تجهیزات درمانی', 'کشاورزی', 'انرژی',
];

export const LEAD_SOURCES = ['نمایشگاه', 'وب‌سایت', 'معرفی', 'تماس سرد', 'اینستاگرام'];

export const ITEM_GROUPS = [
  'قطعات صنعتی', 'تجهیزات اداری', 'خدمات نصب', 'خدمات پشتیبانی',
];

export const UOMS = ['عدد', 'کارتن', 'کیلوگرم', 'ساعت'];

export function fakeFullName(rng, pick) {
  const female = pick(rng, [true, false]);
  const first = pick(rng, female ? FIRST_NAMES_FEMALE : FIRST_NAMES_MALE);
  const last = pick(rng, LAST_NAMES);
  return { first, last, full: `${first} ${last}`, gender: female ? 'زن' : 'مرد' };
}

export function fakeCompanyName(rng, pick) {
  const form = pick(rng, COMPANY_FORMS);
  const core = pick(rng, COMPANY_CORES);
  const suffix = pick(rng, COMPANY_SUFFIXES);
  return `${form} ${core} ${suffix}`;
}

export function fakeProvinceCity(rng, pick) {
  const province = pick(rng, PROVINCES);
  const city = pick(rng, PROVINCE_CITIES[province]);
  return { province, city };
}

// Clearly-fake mobile number — pattern the card specifies (0912000xxxx).
export function fakeMobile(randInt, seq) {
  const suffix = String(seq % 10000).padStart(4, '0');
  return `0912000${suffix}`;
}

// Clearly-fake 11-digit national id / economic id — no real checksum
// algorithm applied on purpose; this is sandbox/demo data, not meant to
// pass real validation. Flagged in README's "برای اجرای زنده بسنج" list.
export function fakeNationalId(seq) {
  return `0${String(1000000000 + seq).slice(-10)}`;
}

export function fakeEconomicId(seq) {
  return `${String(14000000000 + seq).slice(-11)}`;
}

export function fakeEmail(latinSlug, seq) {
  return `${latinSlug}${seq}@example.ir`;
}
