// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-14/index.tsx
'use client';

import { LayoutProvider } from './context';
import { Wrapper } from './components/wrapper';

export function Layout14({ children }: { children: React.ReactNode }) {
  return (
    <LayoutProvider>
      <Wrapper>{children}</Wrapper>
    </LayoutProvider>
  );
}
