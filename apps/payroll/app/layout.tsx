import type { Metadata } from 'next'
import { Toaster } from 'sonner'
import { Providers } from './providers'
import './globals.css'

export const metadata: Metadata = {
  title: { template: '%s | پارس هونام', default: 'سامانه فیش حقوقی - پارس هونام' },
  description: 'سامانه مدیریت فیش‌های حقوقی پرسنل - شرکت صنعت ساختمان پارس هونام (شماره ثبت: ۴۶۴۲۵)',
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
