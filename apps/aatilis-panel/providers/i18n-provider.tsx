'use client';

import { ReactNode, useEffect, useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import { DirectionProvider as RadixDirectionProvider } from '@radix-ui/react-direction';
import { I18N_LANGUAGES } from '@/i18n/config';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Import translation files
import faTranslations from '@/i18n/messages/fa.json';
import enTranslations from '@/i18n/messages/en.json';
import arTranslations from '@/i18n/messages/ar.json';
import esTranslations from '@/i18n/messages/es.json';
import deTranslations from '@/i18n/messages/de.json';
import chTranslations from '@/i18n/messages/ch.json';

const DEFAULT_LANGUAGE_ENTRY = I18N_LANGUAGES.find((lang) => lang.code === 'fa') ?? I18N_LANGUAGES[0];

// init هم‌زمان (sync) در module scope — نه داخل useEffect. resources از قبل
// bundle شدن (نه fetch از شبکه)، پس init بدون async backend واقعاً sync
// تموم می‌شه. این باعث می‌شه اولین رندر (چه سرور چه کلاینت) بلافاصله متن
// فارسی درست رو نشون بده، بدون یک فریم fallback انگلیسی (مثل "Loading...")
// و بدون hydration mismatch. عمداً از LanguageDetector این‌جا استفاده نشده
// چون به localStorage/window نیاز داره که روی سرور وجود ندارن؛ تشخیص زبان
// ذخیره‌شده‌ی کاربر بعد از mount (فقط کلاینت) در useEffect زیر انجام می‌شه.
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      fa: { translation: faTranslations },
      en: { translation: enTranslations },
      ar: { translation: arTranslations },
      es: { translation: esTranslations },
      de: { translation: deTranslations },
      ch: { translation: chTranslations },
    },
    lng: 'fa',
    fallbackLng: 'fa',
    debug: false,
    interpolation: {
      escapeValue: false, // React already does escaping
    },
    react: {
      useSuspense: false, // Important for Next.js SSR
    },
  });
}

const LANGUAGE_STORAGE_KEY = 'language';

interface I18nProviderProps {
  children: ReactNode;
}

function I18nProvider({ children }: I18nProviderProps) {
  const [direction, setDirection] = useState<'ltr' | 'rtl'>(DEFAULT_LANGUAGE_ENTRY.direction);

  useEffect(() => {
    function applyDirection(code: string) {
      const language = I18N_LANGUAGES.find((lang) => lang.code === code);
      if (language) {
        setDirection(language.direction);
        document.documentElement.setAttribute('dir', language.direction);
        document.documentElement.setAttribute('lang', language.code);
      }
    }

    // زبان ذخیره‌شده‌ی کاربر رو فقط بعد از mount (کلاینت) اعمال کن
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved && saved !== i18n.language) {
        i18n.changeLanguage(saved);
      }
    } catch {
      // localStorage در دسترس نیست (مثلاً حالت خصوصی) — از پیش‌فرض استفاده کن
    }

    applyDirection(i18n.language);

    const handleLanguageChange = (lng: string) => {
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
      } catch {
        // نادیده بگیر
      }
      applyDirection(lng);
    };

    i18n.on('languageChanged', handleLanguageChange);
    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
  }, []);

  return (
    <I18nextProvider i18n={i18n}>
      <RadixDirectionProvider dir={direction}>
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
