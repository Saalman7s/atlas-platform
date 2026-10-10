'use client';

import { ReactNode, Suspense } from 'react';
import { SettingsProvider, ThemeProvider, Toaster, TooltipProvider } from '@atlas/ui';
import { APP_SETTINGS } from '@/config/settings.config';
import { TooltipsProvider } from '@/providers/tooltips-provider';
import { AuthProvider } from '@/providers/auth-provider';
import { I18nProvider } from '@/providers/i18n-provider';
import { ModulesProvider } from '@/providers/modules-provider';
import { QueryProvider } from '@/providers/query-provider';

export function PanelProviders({ children }: { children: ReactNode }) {
  return (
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
  );
}
