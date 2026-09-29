'use client';

import { useEffect, useState } from 'react';
import { useEitaa } from '@/providers/eitaa-provider';

interface SafeAreaInset {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface ViewportInfo {
  height: number;
  stableHeight: number;
  isExpanded: boolean;
  safeAreaInset: SafeAreaInset;
  contentSafeAreaInset: SafeAreaInset;
}

/**
 * Hook for managing Eitaa viewport and safe areas
 * 
 * @returns Viewport information and utilities
 * 
 * @example
 * const { height, safeAreaInset, isExpanded } = useEitaaViewport();
 * 
 * // Apply safe area padding
 * <div style={{ paddingTop: safeAreaInset.top }}>
 *   Content
 * </div>
 */
export function useEitaaViewport() {
  const { webApp, isEitaaEnvironment } = useEitaa();
  const [viewportInfo, setViewportInfo] = useState<ViewportInfo>({
    height: 0,
    stableHeight: 0,
    isExpanded: false,
    safeAreaInset: { top: 0, bottom: 0, left: 0, right: 0 },
    contentSafeAreaInset: { top: 0, bottom: 0, left: 0, right: 0 },
  });

  useEffect(() => {
    if (!isEitaaEnvironment || !webApp) {
      return;
    }

    const updateViewport = (event?: { isStateStable?: boolean }) => {
      setViewportInfo({
        height: webApp.viewportHeight || 0,
        stableHeight: webApp.viewportStableHeight || 0,
        isExpanded: webApp.isExpanded || false,
        safeAreaInset: webApp.safeAreaInset || { top: 0, bottom: 0, left: 0, right: 0 },
        contentSafeAreaInset: webApp.contentSafeAreaInset || { top: 0, bottom: 0, left: 0, right: 0 },
      });
    };

    // Initial update
    updateViewport();

    // Listen for viewport changes
    webApp.onEvent('viewportChanged', updateViewport);

    return () => {
      webApp.offEvent('viewportChanged', updateViewport);
    };
  }, [isEitaaEnvironment, webApp]);

  return {
    ...viewportInfo,
    isAvailable: isEitaaEnvironment && !!webApp,
  };
}
