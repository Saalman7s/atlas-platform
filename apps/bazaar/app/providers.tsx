// Source: apps/mizban/app/providers.tsx
"use client"

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import { AuthSessionProvider } from "@/components/providers/session-provider"
import { I18nProvider } from "@/providers/i18n-provider"
import { StoreSettingsProvider } from "@/providers/store-settings-provider"
import { SettingsProvider, ThemeProvider } from "@atlas/ui"
import { APP_SETTINGS } from "@/config/settings.config"

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (error) => {
            const message = error.message || "خطایی رخ داده است. لطفاً دوباره تلاش کنید."
            toast.error(message)
          },
        }),
      })
  )

  return (
    <AuthSessionProvider>
      <I18nProvider>
        <SettingsProvider initialSettings={APP_SETTINGS}>
          <ThemeProvider storageKey="bazaar-theme">
            <QueryClientProvider client={queryClient}>
              <StoreSettingsProvider>{children}</StoreSettingsProvider>
            </QueryClientProvider>
          </ThemeProvider>
        </SettingsProvider>
      </I18nProvider>
    </AuthSessionProvider>
  )
}
