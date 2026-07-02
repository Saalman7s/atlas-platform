import type { Metadata } from 'next'
import { Toaster } from '@/components/ui/sonner'
import { Providers } from './providers'
import './globals.css'

export const metadata: Metadata = {
  title: { template: '%s | AI Print', default: 'پلتفرم چاپ هوشمند' },
  description: 'پلتفرم پردازش تصویر با هوش مصنوعی برای صنعت چاپ',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className="h-full" suppressHydrationWarning>
      <body className="antialiased flex h-full text-base text-foreground bg-background" suppressHydrationWarning>
        <Providers>{children}</Providers>
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  )
}
