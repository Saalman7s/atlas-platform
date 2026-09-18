'use client'

import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { SettingsProvider, ThemeProvider } from '@atlas/ui'
import { AuthSessionProvider } from '@/components/providers/session-provider'
import { I18nProvider } from '@/providers/i18n-provider'
import { APP_SETTINGS } from '@/config/settings.config'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (error) => {
            toast.error(error.message || 'خطایی رخ داده است')
          },
        }),
      }),
  )

  return (
    <AuthSessionProvider>
      <I18nProvider>
        <SettingsProvider initialSettings={APP_SETTINGS}>
          <ThemeProvider storageKey="kalapix-theme">
            <QueryClientProvider client={queryClient}>
              {children}
            </QueryClientProvider>
          </ThemeProvider>
        </SettingsProvider>
      </I18nProvider>
    </AuthSessionProvider>
  )
}
