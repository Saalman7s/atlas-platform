import React, { createContext, useCallback, useContext, useMemo } from 'react'

export type Messages = Record<string, string>

type I18nValue = {
  locale: string
  dir: 'rtl' | 'ltr'
  messages: Messages
  t: (key: string, vars?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nValue>({
  locale: 'fa',
  dir: 'rtl',
  messages: {},
  t: (key) => key,
})

export function I18nProvider({
  children,
  locale = 'fa',
  dir = 'rtl',
  messages,
}: {
  children: React.ReactNode
  locale?: string
  dir?: 'rtl' | 'ltr'
  messages: Messages
}) {
  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      let text = messages[key] ?? key
      if (vars) {
        for (const [name, value] of Object.entries(vars)) {
          text = text.replaceAll(`{${name}}`, String(value))
        }
      }
      return text
    },
    [messages],
  )
  const value = useMemo<I18nValue>(
    () => ({ locale, dir, messages, t }),
    [locale, dir, messages, t],
  )
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nValue {
  return useContext(I18nContext)
}
