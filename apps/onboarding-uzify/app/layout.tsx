import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Vazirmatn } from 'next/font/google';

import './globals.css';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  variable: '--font-vazirmatn',
});

export const metadata: Metadata = {
  title: {
    template: '%s | یوزیفای',
    default: 'یوزیفای - ساخت سایت با هوش مصنوعی',
  },
  description: 'ساخت و میزبانی سایت با هوش مصنوعی — وردپرس، کدنویسی اختصاصی، یا انتقال سایت فعلی شما.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning className={vazirmatn.variable}>
      <body className="antialiased min-h-full">{children}</body>
    </html>
  );
}
