// Source: apps/etebar/providers/i18n-provider.tsx
'use client'

import { ReactNode, useEffect } from 'react'
import { I18nextProvider } from 'react-i18next'
import { DEFAULT_LANGUAGE, LANGUAGE_SWITCHING_ENABLED } from '@/i18n/config'
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import faTranslations from '@/i18n/messages/fa.json'
import enTranslations from '@/i18n/messages/en.json'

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
  useEffect(() => {
    try {
      if (!LANGUAGE_SWITCHING_ENABLED) {
        localStorage.removeItem(LANGUAGE_STORAGE_KEY)
        if (i18n.language !== DEFAULT_LANGUAGE) i18n.changeLanguage(DEFAULT_LANGUAGE)
      }
    } catch {
      // localStorage در دسترس نیست
    }
  }, [])

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
}
