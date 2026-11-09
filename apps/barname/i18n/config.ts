// Source: apps/etebar/i18n/config.ts
export interface Language {
  code: string;
  name: string;
  shortName: string;
  direction: 'ltr' | 'rtl';
  flag: string;
}

export const I18N_LANGUAGES: Language[] = [
  { code: 'fa', name: 'فارسی', shortName: 'FA', direction: 'rtl', flag: '/media/flags/iran.svg' },
  { code: 'en', name: 'English', shortName: 'EN', direction: 'ltr', flag: '/media/flags/united-states.svg' },
];

export const DEFAULT_LANGUAGE = 'fa';

/**
 * اعتبار عملاً فارسی‌زبان است و سوییچر زبان در هدر رندر نمی‌شود؛ باندل انگلیسی فقط برای
 * استانداردماندن پکیج‌ها و استفاده در اپ‌های دیگر نگه داشته می‌شود. با `false`، زبانِ
 * ذخیره‌شده در مرورگر نادیده گرفته و پاک می‌شود — وگرنه یک مقدار جامانده (مثلاً `en` از
 * نسخه‌ای که سوییچر را نشان می‌داد) زبان را برای همیشه قفل می‌کند و راهی برای برگرداندنش نیست.
 * اپی که سوییچر دارد این را `true` می‌گذارد.
 */
export const LANGUAGE_SWITCHING_ENABLED = false;
