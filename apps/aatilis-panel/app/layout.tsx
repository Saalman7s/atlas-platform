import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Metadata } from 'next';

import '@/css/styles.css';
import '@/components/keenicons/assets/styles.css';

export const metadata: Metadata = {
  title: {
    template: '%s | یوزیفای',
    default: 'یوزیفای - ساخت و میزبانی هوشمند وب‌سایت',
  },
  description: 'سامانه تمام‌کار طراحی با هوش مصنوعی و مدیریت میزبانی وب‌سایت‌های وردپرسی',
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning className="h-full">
      <body
        className={cn(
          'antialiased flex h-full text-base text-foreground bg-background',
        )}
      >
        {children}
      </body>
    </html>
  );
}
