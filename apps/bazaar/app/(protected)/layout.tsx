// Source: vendor/metronic/metronic-tailwind-react-starter-kit/app/(layouts)/layout-14/layout.tsx
'use client';

import { Layout14 } from '@/components/layouts/layout-14';
import { ReactNode, useEffect, useState } from 'react';
import { ScreenLoader } from '@/components/screen-loader';

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) return <ScreenLoader />;

  return <Layout14>{children}</Layout14>;
}
