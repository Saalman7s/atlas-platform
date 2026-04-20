"use client"

import { ReactNode, useState } from 'react'
import { SessionProvider } from 'next-auth/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SettingsProvider } from '@/providers/settings-provider'
import { ThemeProvider } from '@/providers/theme-provider'

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())

  return (
    <SessionProvider>
      <ThemeProvider>
        <SettingsProvider>
          <QueryClientProvider client={queryClient}>
            {children}
          </QueryClientProvider>
        </SettingsProvider>
      </ThemeProvider>
    </SessionProvider>
  )
}
