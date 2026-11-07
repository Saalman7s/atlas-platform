// Source: apps/mizban/app/providers.tsx
"use client"

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import { AuthSessionProvider } from "@/components/providers/session-provider"
import { IdleSessionGuard } from "@/providers/idle-session-provider"
import { I18nProvider } from "@/providers/i18n-provider"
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
      <IdleSessionGuard />
      <I18nProvider>
        <SettingsProvider initialSettings={APP_SETTINGS}>
          <ThemeProvider storageKey="smart-org-theme">
            <QueryClientProvider client={queryClient}>
              {children}
            </QueryClientProvider>
          </ThemeProvider>
        </SettingsProvider>
      </I18nProvider>
    </AuthSessionProvider>
  )
}
