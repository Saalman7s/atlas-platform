'use client';

import { ReactNode } from 'react';
import { DirectionProvider } from '@radix-ui/react-direction';

export function I18nProvider({ children }: { children: ReactNode }) {
  return (
    <DirectionProvider dir="rtl">
      {children}
    </DirectionProvider>
  );
}
