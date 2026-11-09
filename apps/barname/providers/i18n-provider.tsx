// Source: apps/etebar/providers/i18n-provider.tsx
'use client';

import { ReactNode, useEffect, useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import { DirectionProvider as RadixDirectionProvider } from '@radix-ui/react-direction';
import { I18N_LANGUAGES, DEFAULT_LANGUAGE, LANGUAGE_SWITCHING_ENABLED } from '@/i18n/config';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Import translation files
import faTranslations from '@/i18n/messages/fa.json';
import enTranslations from '@/i18n/messages/en.json';

const DEFAULT_LANGUAGE_ENTRY =
  I18N_LANGUAGES.find((lang) => lang.code === DEFAULT_LANGUAGE) ?? I18N_LANGUAGES[0];

// init هم‌زمان (sync) در module scope — نه داخل useEffect. resources از قبل
// bundle شدن (نه fetch از شبکه)، پس init بدون async backend واقعاً sync
// تموم می‌شه. این باعث می‌شه اولین رندر (چه سرور چه کلاینت) بلافاصله متن
// فارسی درست رو نشون بده، بدون یک فریم fallback انگلیسی (مثل "Loading...").
// عمداً از LanguageDetector این‌جا استفاده نشده چون به localStorage/window
// نیاز داره که روی سرور وجود ندارن؛ تشخیص زبان ذخیره‌شده‌ی کاربر بعد از
// mount (فقط کلاینت) در useEffect زیر انجام می‌شه.
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      fa: { translation: faTranslations },
      en: { translation: enTranslations },
    },
    lng: DEFAULT_LANGUAGE,
    fallbackLng: DEFAULT_LANGUAGE,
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

    // زبان ذخیره‌شده‌ی کاربر رو فقط بعد از mount (کلاینت) اعمال کن — و فقط اگر این اپ
    // اصلاً سوییچر زبان دارد (LANGUAGE_SWITCHING_ENABLED)؛ وگرنه مقدار جامانده پاک می‌شود
    try {
      if (!LANGUAGE_SWITCHING_ENABLED) {
        localStorage.removeItem(LANGUAGE_STORAGE_KEY);
        if (i18n.language !== DEFAULT_LANGUAGE) i18n.changeLanguage(DEFAULT_LANGUAGE);
      } else {
        const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (saved && saved !== i18n.language) {
          i18n.changeLanguage(saved);
        }
      }
    } catch {
      // localStorage در دسترس نیست (مثلاً حالت خصوصی) — از پیش‌فرض استفاده کن
    }

    applyDirection(i18n.language);

    const handleLanguageChange = (lng: string) => {
      try {
        if (LANGUAGE_SWITCHING_ENABLED) localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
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
  const [currentLanguage, setCurrentLanguage] = useState(DEFAULT_LANGUAGE_ENTRY);

  useEffect(() => {
    const syncLanguage = (lng: string) => {
      const language = I18N_LANGUAGES.find((lang) => lang.code === lng);
      if (language) {
        setCurrentLanguage(language);
      }
    };

    syncLanguage(i18n.language);
    i18n.on('languageChanged', syncLanguage);

    return () => {
      i18n.off('languageChanged', syncLanguage);
    };
  }, []);

  const changeLanguage = (code: string) => {
    i18n.changeLanguage(code);
  };

  return {
    languageCode: currentLanguage.code,
    language: currentLanguage,
    changeLanguage,
  };
};

export { I18nProvider, useLanguage };
