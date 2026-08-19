// Source: apps/mizban/app/layout.tsx
import type { Metadata } from 'next'
import { Toaster } from 'sonner'
import { Providers } from './providers'
import './globals.css'

export const metadata: Metadata = {
  title: { template: '%s | وکیل یار', default: 'وکیل یار - پلتفرم مدیریت دفاتر وکالت' },
  description: 'پلتفرم مدیریت دفاتر وکالت',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className="h-full" suppressHydrationWarning>
      <body className="antialiased flex h-full text-base text-foreground bg-background">
        <Providers>{children}</Providers>
        <Toaster position="top-center" richColors closeButton dir="rtl" />
      </body>
    </html>
  )
}
