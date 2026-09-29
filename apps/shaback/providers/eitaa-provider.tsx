'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

// Eitaa WebApp SDK types
interface EitaaWebApp {
  initData: string;
  initDataUnsafe: any;
  version: string;
  platform: string;
  colorScheme: 'light' | 'dark';
  themeParams: any;
  isExpanded: boolean;
  isActive: boolean;
  isFullscreen: boolean;
  viewportHeight: number;
  viewportStableHeight: number;
  headerColor: string;
  backgroundColor: string;
  bottomBarColor: string;
  isClosingConfirmationEnabled: boolean;
  isVerticalSwipesEnabled: boolean;
  safeAreaInset: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  contentSafeAreaInset: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  
  // Methods
  ready: () => void;
  expand: () => void;
  close: () => void;
  enableClosingConfirmation: () => void;
  disableClosingConfirmation: () => void;
  enableVerticalSwipes: () => void;
  disableVerticalSwipes: () => void;
  setHeaderColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  setBottomBarColor: (color: string) => void;
  requestFullscreen: () => void;
  exitFullscreen: () => void;
  lockOrientation: () => void;
  unlockOrientation: () => void;
  requestContact: (callback: (isOk: boolean, data: any) => void) => void;
  showPopup: (params: any, callback?: (buttonId: string) => void) => void;
  showAlert: (message: string, callback?: () => void) => void;
  showConfirm: (message: string, callback?: (isOk: boolean) => void) => void;
  showScanQrPopup: (params: any, callback?: (data: string) => void) => void;
  closeScanQrPopup: () => void;
  openLink: (url: string, options?: any) => void;
  openTelegramLink: (url: string) => void;
  shareToStory: (mediaUrl: string, params?: any) => void;
  switchInlineQuery: (query: string, chatTypes?: string[]) => void;
  sendData: (data: string) => void;
  
  // Events
  onEvent: (eventType: string, callback: Function) => void;
  offEvent: (eventType: string, callback: Function) => void;
  
  // Haptic feedback
  HapticFeedback: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged: () => void;
  };
  
  // Back button
  BackButton: {
    isVisible: boolean;
    show: () => void;
    hide: () => void;
    onClick: (callback: () => void) => void;
    offClick: (callback: () => void) => void;
  };
  
  // Settings button
  SettingsButton: {
    isVisible: boolean;
    show: () => void;
    hide: () => void;
    onClick: (callback: () => void) => void;
    offClick: (callback: () => void) => void;
  };
}

interface EitaaContextType {
  webApp: EitaaWebApp | null;
  isEitaaEnvironment: boolean;
  isReady: boolean;
}

const EitaaContext = createContext<EitaaContextType>({
  webApp: null,
  isEitaaEnvironment: false,
  isReady: false,
});

export const useEitaa = () => useContext(EitaaContext);

interface EitaaProviderProps {
  children: ReactNode;
}

export function EitaaProvider({ children }: EitaaProviderProps) {
  const [webApp, setWebApp] = useState<EitaaWebApp | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isEitaaEnvironment, setIsEitaaEnvironment] = useState(false);

  useEffect(() => {
    // Load Eitaa SDK script if not already loaded
    const loadScript = () => {
      if (document.querySelector('script[src="https://developer.eitaa.com/eitaa-web-app.js"]')) {
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://developer.eitaa.com/eitaa-web-app.js';
      script.async = true;
      document.head.appendChild(script);
    };

    loadScript();

    // Check for Eitaa WebApp availability
    const checkEitaaWebApp = () => {
      // چک می‌کنیم که آیا واقعا در محیط ایتا هستیم
      // اگر initData خالی باشد، یعنی در مرورگر عادی هستیم
      if (
        typeof window !== 'undefined' && 
        window.Eitaa?.WebApp &&
        window.Eitaa.WebApp.initData && 
        window.Eitaa.WebApp.initData.length > 0
      ) {
        const webapp = window.Eitaa.WebApp as EitaaWebApp;
        setWebApp(webapp);
        setIsEitaaEnvironment(true);
        
        // Initialize WebApp
        webapp.ready();
        webapp.expand();
        webapp.disableVerticalSwipes();
        
        setIsReady(true);
        return true;
      }
      return false;
    };

    // Try immediately
    if (checkEitaaWebApp()) {
      return;
    }

    // Poll for SDK availability
    const interval = setInterval(() => {
      if (checkEitaaWebApp()) {
        clearInterval(interval);
      }
    }, 100);

    // Cleanup after 5 seconds
    const timeout = setTimeout(() => {
      clearInterval(interval);
      setIsReady(true);
    }, 5000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, []);

  return (
    <EitaaContext.Provider value={{ webApp, isEitaaEnvironment, isReady }}>
      {children}
    </EitaaContext.Provider>
  );
}

// Declare global types
declare global {
  interface Window {
    Eitaa?: {
      WebApp?: EitaaWebApp;
    };
  }
}
