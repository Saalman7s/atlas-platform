// Source: vendor/metronic/metronic-tailwind-react-starter-kit/hooks/use-mobile.tsx
'use client';

import * as React from 'react';

const MOBILE_BREAKPOINT = 1024;

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined);

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    mql.addEventListener('change', onChange);
    onChange(); // مقدار اولیه از طریق callback تا از setState مستقیم در effect پرهیز شود
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return !!isMobile;
}
