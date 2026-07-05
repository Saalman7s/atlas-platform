'use client';

import * as React from 'react';

const DEFAULT_MOBILE_BREAKPOINT = 992;

function subscribe(breakpoint: number, callback: () => void) {
  const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

export function useIsMobile(breakpoint: number = DEFAULT_MOBILE_BREAKPOINT) {
  return React.useSyncExternalStore(
    (callback) => subscribe(breakpoint, callback),
    () => window.innerWidth < breakpoint,
    () => false,
  );
}
