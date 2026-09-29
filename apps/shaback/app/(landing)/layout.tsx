'use client';

import { useEitaaTheme } from '@/hooks/useEitaaTheme';
import { useEitaaViewport } from '@/hooks/useEitaaViewport';
import { useEitaaBackButton } from '@/hooks/useEitaaBackButton';
import { useEitaa } from '@/providers/eitaa-provider';
import { usePathname } from 'next/navigation';
import { ReactNode } from 'react';

export default function LandingLayout({ children }: { children: ReactNode }) {
  const { isEitaaEnvironment } = useEitaa();
  const pathname = usePathname();
  const isRoot = pathname === '/';

  // Eitaa integration
  useEitaaTheme(); // همگام‌سازی تم با ایتا
  const { height: viewportHeight } = useEitaaViewport(); // مدیریت viewport

  // Back button: روی صفحه اصلی (ریشه) مخفی است، روی صفحات داخلی landing
  // (مثل /post-schedule) نمایش داده می‌شود تا کاربر بتواند به صفحه قبلی برگردد.
  useEitaaBackButton({ forceHide: isRoot });

  // اعمال ارتفاع viewport و safe areas برای محیط ایتا
  // فقط در محیط ایتا wrapper اضافه می‌کنیم
  if (isEitaaEnvironment && viewportHeight) {
    return (
      <div style={{
        minHeight: `${viewportHeight}px`,
        paddingTop: 'var(--tg-safe-area-inset-top, 0)',
        paddingBottom: 'var(--tg-safe-area-inset-bottom, 0)'
      }}>
        {children}
      </div>
    );
  }

  return <>{children}</>;
}
