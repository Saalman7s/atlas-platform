'use client';

import Script from 'next/script';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@/store/authStore';

declare global {
  interface Window {
    Goftino?: {
      open: () => void;
      close: () => void;
      toggle: () => void;
      setWidget: (opts: { hasIcon?: boolean }) => void;
      setUser: (user: Record<string, unknown>) => void;
    };
  }
}

interface GoftinoContextValue {
  open: () => void;
  isReady: boolean;
}

const GoftinoContext = createContext<GoftinoContextValue | null>(null);

export function useGoftino(): GoftinoContextValue | null {
  return useContext(GoftinoContext);
}

interface GoftinoProviderProps {
  goftinoKey?: string;
  children: React.ReactNode;
}

/** Goftino chat widget provider. Hides default icon; use header button to open. */
export function GoftinoProvider({ goftinoKey, children }: GoftinoProviderProps) {
  const [isReady, setIsReady] = useState(false);
  const readyRef = useRef(false);
  const user = useAuthStore((s) => s.user);

  const open = useCallback(() => {
    if (typeof window !== 'undefined' && window.Goftino?.open) {
      window.Goftino.open();
    }
  }, []);

  const initWidget = useCallback(() => {
    if (readyRef.current) return;
    const attempt = () => {
      if (window.Goftino) {
        readyRef.current = true;
        window.Goftino.setWidget?.({ hasIcon: false });
        setIsReady(true);
      } else {
        setTimeout(attempt, 100);
      }
    };
    attempt();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.Goftino || !isReady) return;
    const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.full_name || user?.phone;
    window.Goftino.setUser?.({
      name: name || undefined,
      email: user?.email || undefined,
      phone: user?.phone || undefined,
    });
  }, [isReady, user]);

  if (!goftinoKey?.trim()) {
    return <>{children}</>;
  }

  const key = goftinoKey.trim();
  const scriptUrl = key.startsWith('http')
    ? key
    : `https://user-${key}.goftino.com/code/goftino.js`;

  return (
    <GoftinoContext.Provider value={{ open, isReady }}>
      <Script
        src={scriptUrl}
        strategy="afterInteractive"
        onLoad={initWidget}
      />
      {children}
    </GoftinoContext.Provider>
  );
}
