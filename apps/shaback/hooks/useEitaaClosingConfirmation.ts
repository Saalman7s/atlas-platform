'use client';

import { useEffect } from 'react';
import { useEitaa } from '@/providers/eitaa-provider';

/**
 * Hook for managing Eitaa closing confirmation
 * 
 * @param enabled Whether to enable closing confirmation
 * 
 * @example
 * // Enable confirmation when form has unsaved changes
 * const [hasChanges, setHasChanges] = useState(false);
 * useEitaaClosingConfirmation(hasChanges);
 */
export function useEitaaClosingConfirmation(enabled: boolean) {
  const { webApp, isEitaaEnvironment } = useEitaa();

  useEffect(() => {
    if (!isEitaaEnvironment || !webApp) {
      return;
    }

    if (enabled) {
      webApp.enableClosingConfirmation();
    } else {
      webApp.disableClosingConfirmation();
    }

    return () => {
      if (webApp.disableClosingConfirmation) {
        webApp.disableClosingConfirmation();
      }
    };
  }, [isEitaaEnvironment, webApp, enabled]);

  return {
    isAvailable: isEitaaEnvironment && !!webApp,
  };
}
