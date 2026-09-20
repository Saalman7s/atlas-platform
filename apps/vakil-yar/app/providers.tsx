// Source: apps/mizban/app/providers.tsx (TooltipsProvider omitted — @/components/ui/tooltip not ported yet)
"use client"

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import { AuthSessionProvider } from "@/components/providers/session-provider"
import { I18nProvider } from "@/providers/i18n-provider"
import { MotionProvider, SettingsProvider, ThemeProvider } from "@atlas/ui"
import { APP_SETTINGS } from "@/config/settings.config"
import { branding } from "@/config/branding"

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
          <ThemeProvider storageKey={`${branding.storageKey}-theme`}>
            <QueryClientProvider client={queryClient}>
              {/* MotionConfig reducedMotion="user" — لایه‌ی اول احترام به
                  prefers-reduced-motion (لایه‌ی دوم styles/motion.css است). */}
              <MotionProvider>{children}</MotionProvider>
            </QueryClientProvider>
          </ThemeProvider>
        </SettingsProvider>
      </I18nProvider>
    </AuthSessionProvider>
  )
}
