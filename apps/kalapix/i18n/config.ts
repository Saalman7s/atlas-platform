// Source: apps/etebar/i18n/config.ts
export interface Language {
  code: string
  name: string
  shortName: string
  direction: 'ltr' | 'rtl'
}

export const I18N_LANGUAGES: Language[] = [
  { code: 'fa', name: 'فارسی', shortName: 'FA', direction: 'rtl' },
  { code: 'en', name: 'English', shortName: 'EN', direction: 'ltr' },
]

export const DEFAULT_LANGUAGE = 'fa'

/**
 * کالاپیکس تک‌مستأجر و فارسی‌زبان است و سوییچر زبان ندارد؛ باندل انگلیسی فقط برای
 * defaultValue در useTranslation() و استانداردماندن با @atlas/ui نگه داشته می‌شود.
 */
export const LANGUAGE_SWITCHING_ENABLED = false
