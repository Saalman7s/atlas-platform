// Source: apps/etebar/app/providers.tsx
"use client"

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import { SessionProvider } from "next-auth/react"
import { I18nProvider } from "@/providers/i18n-provider"
import { TooltipsProvider } from "@/providers/tooltips-provider"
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
    <SessionProvider>
      <I18nProvider>
        <SettingsProvider initialSettings={APP_SETTINGS}>
          <ThemeProvider storageKey="barname-theme">
            <TooltipsProvider>
              <QueryClientProvider client={queryClient}>
                {children}
              </QueryClientProvider>
            </TooltipsProvider>
          </ThemeProvider>
        </SettingsProvider>
      </I18nProvider>
    </SessionProvider>
  )
}
