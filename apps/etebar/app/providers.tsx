"use client"

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import { AuthSessionProvider } from "@/components/providers/session-provider"
import { ThemeProvider } from "@/providers/theme-provider"
import { I18nProvider } from "@/providers/i18n-provider"
import { TooltipsProvider } from "@/providers/tooltips-provider"
import { SettingsProvider } from "@atlas/ui"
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
          <ThemeProvider>
            <TooltipsProvider>
              <QueryClientProvider client={queryClient}>
                {children}
              </QueryClientProvider>
            </TooltipsProvider>
          </ThemeProvider>
        </SettingsProvider>
      </I18nProvider>
    </AuthSessionProvider>
  )
}
