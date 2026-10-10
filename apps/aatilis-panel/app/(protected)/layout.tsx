'use client';

import { PanelProviders } from '@/providers/panel-providers';
import { ProtectedShell } from './protected-shell';

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PanelProviders>
      <ProtectedShell>{children}</ProtectedShell>
    </PanelProviders>
  );
}
