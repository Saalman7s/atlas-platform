import '@/components/keenicons/assets/styles.css';
import { Toaster } from '@/components/ui/sonner';
import '@/css/styles.css';
import '@/css/eitaa.css';
import { cn } from '@/lib/utils';
import { AuthProvider } from '@/providers/auth-provider';
import { EitaaProvider } from '@/providers/eitaa-provider';
import { GoftinoProvider } from '@/providers/goftino-provider';
import { ChatwootProvider } from '@/providers/chatwoot-provider';
import { I18nProvider } from '@/providers/i18n-provider';
import { ModulesProvider } from '@/providers/modules-provider';
import { QueryProvider } from '@/providers/query-provider';
import { SettingsProvider } from '@/providers/settings-provider';
import { ThemeProvider } from '@/providers/theme-provider';
import { TooltipsProvider } from '@/providers/tooltips-provider';
import { Metadata } from 'next';
import { ReactNode, Suspense } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { GlobalErrorInitializer } from '@/components/GlobalErrorInitializer';

import '@/css/iranian.fonts.css';
import '@/css/rtl.css';

export const metadata: Metadata = {
  title: {
    template: '%s | شبک',
    default: 'شبک - مدیریت شبکه‌های اجتماعی',
  },
  description: 'پلتفرم مدیریت حرفه‌ای شبکه‌های اجتماعی ایرانی',
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html className="h-full" suppressHydrationWarning dir="rtl" lang="fa">
      <body
        className={cn(
          'antialiased flex h-full text-base text-foreground bg-background',
        )}
      >
        <QueryProvider>
          <GlobalErrorInitializer />
          <ErrorBoundary>
          <AuthProvider>
            <EitaaProvider>
              <SettingsProvider>
                <ThemeProvider>
                  <I18nProvider>
                    <TooltipsProvider>
                      <ChatwootProvider
                        websiteToken={process.env.NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN}
                        baseUrl={process.env.NEXT_PUBLIC_CHATWOOT_BASE_URL}
                      >
                      <GoftinoProvider goftinoKey={process.env.NEXT_PUBLIC_GOFTINO_KEY}>
                      <ModulesProvider>
                        <Suspense>{children}</Suspense>
                        <Toaster />
                      </ModulesProvider>
                      </GoftinoProvider>
                      </ChatwootProvider>
                    </TooltipsProvider>
                  </I18nProvider>
                </ThemeProvider>
              </SettingsProvider>
            </EitaaProvider>
          </AuthProvider>
          </ErrorBoundary>
        </QueryProvider>
      </body>
    </html>
  );
}
