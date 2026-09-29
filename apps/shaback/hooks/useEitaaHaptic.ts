'use client';

import { useCallback } from 'react';
import { useEitaa } from '@/providers/eitaa-provider';

type ImpactStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
type NotificationType = 'error' | 'success' | 'warning';

/**
 * Hook for Eitaa haptic feedback
 * 
 * @returns Haptic feedback functions
 * 
 * @example
 * const { impactOccurred, notificationOccurred, selectionChanged } = useEitaaHaptic();
 * 
 * // On button click
 * <button onClick={() => {
 *   impactOccurred('medium');
 *   handleSubmit();
 * }}>
 *   Submit
 * </button>
 * 
 * // On success
 * notificationOccurred('success');
 * 
 * // On selection change
 * selectionChanged();
 */
export function useEitaaHaptic() {
  const { webApp, isEitaaEnvironment } = useEitaa();

  const impactOccurred = useCallback((style: ImpactStyle = 'medium') => {
    if (isEitaaEnvironment && webApp?.HapticFeedback) {
      webApp.HapticFeedback.impactOccurred(style);
    }
  }, [isEitaaEnvironment, webApp]);

  const notificationOccurred = useCallback((type: NotificationType) => {
    if (isEitaaEnvironment && webApp?.HapticFeedback) {
      webApp.HapticFeedback.notificationOccurred(type);
    }
  }, [isEitaaEnvironment, webApp]);

  const selectionChanged = useCallback(() => {
    if (isEitaaEnvironment && webApp?.HapticFeedback) {
      webApp.HapticFeedback.selectionChanged();
    }
  }, [isEitaaEnvironment, webApp]);

  return {
    impactOccurred,
    notificationOccurred,
    selectionChanged,
    isAvailable: isEitaaEnvironment && !!webApp?.HapticFeedback,
  };
}
