'use client';

import { useEitaaTheme } from '@/hooks/useEitaaTheme';
import { useEitaaViewport } from '@/hooks/useEitaaViewport';
import { useEitaaGlobalBackButton, useNavigationStackTracking } from '@/hooks/useEitaaBackButton';
import { ReactNode } from 'react';
import { BrandedLayout } from './layouts/branded';

// صفحه ورود، ریشه ناوبری بخش auth است
const AUTH_ROOT_PATHS = ['/signin'];

export default function Layout({ children }: { children: ReactNode }) {
  useEitaaTheme();
  const { height: viewportHeight } = useEitaaViewport();
  useEitaaGlobalBackButton();
  useNavigationStackTracking(AUTH_ROOT_PATHS);

  const style = viewportHeight ? { height: `${viewportHeight}px` } : undefined;

  return <BrandedLayout style={style}>{children}</BrandedLayout>;
}
