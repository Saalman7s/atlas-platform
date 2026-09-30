'use client';
import { I18N_LANGUAGES } from '@/i18n/config';
import { DirectionProvider as RadixDirectionProvider } from '@radix-ui/react-direction';
import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { ReactNode, useEffect } from 'react';
import { I18nextProvider, initReactI18next } from 'react-i18next';

// Import translation files
import arTranslations from '@/i18n/messages/ar.json';
import chTranslations from '@/i18n/messages/ch.json';
import deTranslations from '@/i18n/messages/de.json';
import enTranslations from '@/i18n/messages/en.json';
import esTranslations from '@/i18n/messages/es.json';
import faTranslations from '@/i18n/messages/fa.json';

interface I18nProviderProps {
  children: ReactNode;
}

const resources = {
  en: { translation: enTranslations },
  ar: { translation: arTranslations },
  es: { translation: esTranslations },
  de: { translation: deTranslations },
  ch: { translation: chTranslations },
  fa: { translation: faTranslations },
};

// init هم‌زمان (sync) در module scope — نه پشت `typeof window !== 'undefined'` و نه
// داخل useEffect (هم‌راستا با apps/etebar/providers/i18n-provider.tsx). resources از
// قبل bundle شده‌اند (نه fetch از شبکه)، پس init روی سرور هم واقعاً sync تموم می‌شه و
// i18n قبل از اولین رندر — چه سرور چه کلاینت — آماده‌ست. با گارد قبلی، سمت سرور i18n
// اصلاً init نمی‌شد؛ یعنی هر t() سمت سرور یا کلید خام برمی‌گردوند یا throw می‌کرد، و
// کلاینت بعد از init واقعی متن فارسی درست رو نشون می‌داد — یک mismatch تضمین‌شده روی
// هر بار لود صفحه. LanguageDetector این‌جا امن است چون هر detector (از جمله
// localStorage) وقتی `window` وجود نداره صراحتاً `undefined` برمی‌گردونه
// (i18next-browser-languagedetector src, localStorageAvailable/lookup) و به fallbackLng
// می‌افته — throw یا کرش نمی‌کنه.
if (!i18n.isInitialized) {
  i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources,
      // No explicit `lng` here on purpose: passing one makes i18next skip the
      // LanguageDetector entirely, so the `detection` block below never ran and
      // a stored language choice was discarded on every reload.
      fallbackLng: 'fa',
      debug: false,
      interpolation: {
        escapeValue: false,
      },
      detection: {
        // localStorage only. 'navigator'/'htmlTag' are deliberately left out:
        // this is a Persian-first product and plenty of Iranian users run an
        // English-locale browser, so letting the browser decide would flip
        // first-time visitors to English. Anyone who hasn't chosen a language
        // falls through to fallbackLng ('fa') instead.
        //
        // Why localStorage-only, concretely: an earlier version passed an
        // explicit `lng`, which makes i18next skip the LanguageDetector
        // entirely — this `detection` block never ran, and the user's saved
        // language was silently discarded on every reload. Fixed in the
        // shaback repo by 89d9e91 ("stop discarding the user's saved language
        // on every reload"). Don't "simplify" this back to a fixed `lng`.
        order: ['localStorage'],
        caches: ['localStorage'],
        lookupLocalStorage: 'language',
      },
      react: {
        useSuspense: false,
      },
    });
}

function I18nProvider({ children }: I18nProviderProps) {
  useEffect(() => {
    const handleLanguageChange = (lng: string) => {
      const language = I18N_LANGUAGES.find((lang) => lang.code === lng);
      if (language?.direction) {
        document.documentElement.setAttribute('dir', language.direction);
      }
    };

    if (i18n.language) {
      handleLanguageChange(i18n.language);
    }

    i18n.on('languageChanged', handleLanguageChange);

    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
  }, []);

  const currentLanguage = I18N_LANGUAGES.find((lang) => lang.code === (i18n.language || 'fa')) || I18N_LANGUAGES[0];

  return (
    <I18nextProvider i18n={i18n}>
      <RadixDirectionProvider dir={currentLanguage.direction}>
        {children}
      </RadixDirectionProvider>
    </I18nextProvider>
  );
}

const useLanguage = () => {
  const currentLanguage = I18N_LANGUAGES.find((lang) => lang.code === i18n.language) || I18N_LANGUAGES[0];

  const changeLanguage = (code: string) => {
    i18n.changeLanguage(code);
  };

  return {
    languageCode: i18n.language,
    language: currentLanguage,
    changeLanguage,
  };
};

export { I18nProvider, useLanguage };
