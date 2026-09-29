'use client';

import { useEffect, useState } from 'react';
import { useEitaa } from '@/providers/eitaa-provider';

interface EitaaThemeColors {
  bgColor?: string;
  textColor?: string;
  hintColor?: string;
  linkColor?: string;
  buttonColor?: string;
  buttonTextColor?: string;
  secondaryBgColor?: string;
  headerBgColor?: string;
  accentTextColor?: string;
  sectionBgColor?: string;
  sectionHeaderTextColor?: string;
  subtitleTextColor?: string;
  destructiveTextColor?: string;
}

/**
 * Hook for accessing and managing Eitaa theme
 * 
 * @returns Theme information and utilities
 * 
 * @example
 * const { colorScheme, themeParams, setHeaderColor } = useEitaaTheme();
 * 
 * // Check if dark mode
 * if (colorScheme === 'dark') {
 *   // Apply dark styles
 * }
 * 
 * // Set custom header color
 * setHeaderColor('#1a73e8');
 */
export function useEitaaTheme() {
  const { webApp, isEitaaEnvironment } = useEitaa();
  const [colorScheme, setColorScheme] = useState<'light' | 'dark'>('light');
  const [themeParams, setThemeParams] = useState<EitaaThemeColors>({});

  useEffect(() => {
    if (!isEitaaEnvironment || !webApp) {
      return;
    }

    // Set initial values
    setColorScheme(webApp.colorScheme || 'light');
    setThemeParams(webApp.themeParams || {});

    // Listen for theme changes
    const handleThemeChange = () => {
      setColorScheme(webApp.colorScheme || 'light');
      setThemeParams(webApp.themeParams || {});
    };

    webApp.onEvent('themeChanged', handleThemeChange);

    return () => {
      webApp.offEvent('themeChanged', handleThemeChange);
    };
  }, [isEitaaEnvironment, webApp]);

  const setHeaderColor = (color: string) => {
    if (webApp?.setHeaderColor) {
      webApp.setHeaderColor(color);
    }
  };

  const setBackgroundColor = (color: string) => {
    if (webApp?.setBackgroundColor) {
      webApp.setBackgroundColor(color);
    }
  };

  const setBottomBarColor = (color: string) => {
    if (webApp?.setBottomBarColor) {
      webApp.setBottomBarColor(color);
    }
  };

  return {
    colorScheme,
    themeParams,
    isDark: colorScheme === 'dark',
    isLight: colorScheme === 'light',
    setHeaderColor,
    setBackgroundColor,
    setBottomBarColor,
    isAvailable: isEitaaEnvironment && !!webApp,
  };
}
