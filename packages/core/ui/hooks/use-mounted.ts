// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-mounted.ts
import * as React from 'react';

const emptySubscribe = () => () => {};

export function useMounted() {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}
