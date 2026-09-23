import type { Metadata } from 'next'
import { Toaster } from 'sonner'
import { Providers } from './providers'
import { branding } from '@/config/branding'
import './globals.css'

export const metadata: Metadata = {
  title: {
    template: `%s | ${branding.name}`,
    default: `${branding.tagline} - ${branding.name}`,
  },
  description: `${branding.description} - ${branding.legalName} (شماره ثبت: ${branding.registrationNumber})`,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className="h-full" suppressHydrationWarning>
      <body className="antialiased flex h-full text-base text-foreground bg-background" suppressHydrationWarning>
        <Providers>{children}</Providers>
        <Toaster position="top-center" richColors closeButton dir="rtl" />
      </body>
    </html>
  )
}
