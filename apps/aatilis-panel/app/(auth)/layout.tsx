'use client';

import { ReactNode } from 'react';
import { PanelProviders } from '@/providers/panel-providers';
import { BrandedLayout } from './layouts/branded';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <PanelProviders>
      <BrandedLayout>{children}</BrandedLayout>
    </PanelProviders>
  );
}
