"use client"

import { ReactNode, useState } from 'react'
import { SessionProvider } from 'next-auth/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from '@/providers/theme-provider'
import { I18nProvider } from '@/providers/i18n-provider'
import { SettingsProvider } from '@atlas/ui'
import { APP_SETTINGS } from '@/config/settings.config'

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())

  return (
    <SessionProvider>
      <I18nProvider>
        <SettingsProvider initialSettings={APP_SETTINGS}>
          <ThemeProvider>
              <QueryClientProvider client={queryClient}>
                {children}
              </QueryClientProvider>
          </ThemeProvider>
        </SettingsProvider>
      </I18nProvider>
    </SessionProvider>
  )
}
