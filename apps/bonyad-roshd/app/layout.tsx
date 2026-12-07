import type { Metadata } from 'next'
import { Toaster } from 'sonner'
import { branding } from '@/config/branding'
import { Providers } from './providers'
import './globals.css'

export const metadata: Metadata = {
  title: { template: `%s | ${branding.name}`, default: branding.name },
  description: branding.description,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fa" dir="rtl" className="h-full" suppressHydrationWarning>
      <body className="antialiased flex h-full w-full min-w-0 flex-col text-base text-foreground bg-background">
        <Providers>{children}</Providers>
        <Toaster position="top-center" richColors closeButton dir="rtl" />
      </body>
    </html>
  )
}
