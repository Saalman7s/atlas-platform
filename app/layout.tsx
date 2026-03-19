import type { Metadata } from 'next'
import { Toaster } from 'sonner'
import { Providers } from './providers'
import './globals.css'

export const metadata: Metadata = {
  title: { template: '%s | اعتبار', default: 'اعتبار - سامانه مدیریت اعتبارات' },
  description: 'سامانه مدیریت اعتبارات سازمانی',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body className="antialiased min-h-screen bg-background text-foreground">
        <Providers>{children}</Providers>
        <Toaster position="top-center" richColors closeButton dir="rtl" />
      </body>
    </html>
  )
}
