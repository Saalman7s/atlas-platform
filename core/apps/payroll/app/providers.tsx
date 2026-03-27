"use client"

import { ReactNode } from 'react'
import { SessionProvider } from 'next-auth/react'
import { SettingsProvider } from '@/providers/settings-provider'
import { ThemeProvider } from '@/providers/theme-provider'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider attribute="class" defaultTheme="light">
        <SettingsProvider>
          {children}
        </SettingsProvider>
      </ThemeProvider>
    </SessionProvider>
  )
}
