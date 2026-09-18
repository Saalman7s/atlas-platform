// Source: apps/etebar/providers/i18n-provider.tsx
'use client'

import { ReactNode, useEffect, useState } from 'react'
import { I18nextProvider } from 'react-i18next'
import { DirectionProvider as RadixDirectionProvider } from '@radix-ui/react-direction'
import { I18N_LANGUAGES, DEFAULT_LANGUAGE, LANGUAGE_SWITCHING_ENABLED } from '@/i18n/config'
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import faTranslations from '@/i18n/messages/fa.json'
import enTranslations from '@/i18n/messages/en.json'

const DEFAULT_LANGUAGE_ENTRY =
  I18N_LANGUAGES.find((lang) => lang.code === DEFAULT_LANGUAGE) ?? I18N_LANGUAGES[0]

// init هم‌زمان (sync) در module scope — نه داخل useEffect، تا اولین رندر (سرور یا کلاینت)
// بلافاصله متن فارسی درست را نشان دهد، بدون یک فریم fallback انگلیسی.
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      fa: { translation: faTranslations },
      en: { translation: enTranslations },
    },
    lng: DEFAULT_LANGUAGE,
    fallbackLng: DEFAULT_LANGUAGE,
    debug: false,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  })
}

const LANGUAGE_STORAGE_KEY = 'language'

export function I18nProvider({ children }: { children: ReactNode }) {
  const [direction, setDirection] = useState<'ltr' | 'rtl'>(DEFAULT_LANGUAGE_ENTRY.direction)

  useEffect(() => {
    function applyDirection(code: string) {
      const language = I18N_LANGUAGES.find((lang) => lang.code === code)
      if (language) {
        setDirection(language.direction)
        document.documentElement.setAttribute('dir', language.direction)
        document.documentElement.setAttribute('lang', language.code)
      }
    }

    try {
      if (!LANGUAGE_SWITCHING_ENABLED) {
        localStorage.removeItem(LANGUAGE_STORAGE_KEY)
        if (i18n.language !== DEFAULT_LANGUAGE) i18n.changeLanguage(DEFAULT_LANGUAGE)
      } else {
        const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY)
        if (saved && saved !== i18n.language) {
          i18n.changeLanguage(saved)
        }
      }
    } catch {
      // localStorage در دسترس نیست
    }

    applyDirection(i18n.language)

    const handleLanguageChange = (lng: string) => {
      try {
        if (LANGUAGE_SWITCHING_ENABLED) localStorage.setItem(LANGUAGE_STORAGE_KEY, lng)
      } catch {
        // نادیده بگیر
      }
      applyDirection(lng)
    }

    i18n.on('languageChanged', handleLanguageChange)
    return () => {
      i18n.off('languageChanged', handleLanguageChange)
    }
  }, [])

  return (
    <I18nextProvider i18n={i18n}>
      <RadixDirectionProvider dir={direction}>{children}</RadixDirectionProvider>
    </I18nextProvider>
  )
}
