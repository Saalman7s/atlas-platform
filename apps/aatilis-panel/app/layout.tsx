import { ReactNode, Suspense } from 'react';
import { cn } from '@/lib/utils';
import { SettingsProvider, ThemeProvider, Toaster, TooltipProvider } from '@atlas/ui';
import { APP_SETTINGS } from '@/config/settings.config';
import { TooltipsProvider } from '@/providers/tooltips-provider';
import { Metadata } from 'next';
import { AuthProvider } from '@/providers/auth-provider';
import { I18nProvider } from '@/providers/i18n-provider';
import { ModulesProvider } from '@/providers/modules-provider';
import { QueryProvider } from '@/providers/query-provider';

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
    <html className="h-full" suppressHydrationWarning>
      <body
        className={cn(
          'antialiased flex h-full text-base text-foreground bg-background',
        )}
      >
        <QueryProvider>
          <AuthProvider>
            <SettingsProvider initialSettings={APP_SETTINGS}>
              <ThemeProvider storageKey="nextjs-theme">
                <TooltipProvider delayDuration={0}>
                  <I18nProvider>
                    <TooltipsProvider>
                      <ModulesProvider>
                        <Suspense>{children}</Suspense>
                        <Toaster />
                      </ModulesProvider>
                    </TooltipsProvider>
                  </I18nProvider>
                </TooltipProvider>
              </ThemeProvider>
            </SettingsProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
