'use client';

import Script from 'next/script';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@/store/authStore';

declare global {
  interface Window {
    $chatwoot?: {
      toggle: (state?: 'open' | 'close') => void;
      setUser: (identifier: string, user: Record<string, unknown>) => void;
      reset: () => void;
    };
    chatwootSettings?: {
      hideMessageBubble?: boolean;
      position?: 'left' | 'right';
      locale?: string;
      type?: 'standard' | 'expanded_bubble';
    };
  }
}

interface ChatwootContextValue {
  open: () => void;
  close: () => void;
  toggle: () => void;
  isReady: boolean;
}

const ChatwootContext = createContext<ChatwootContextValue | null>(null);

export function useChatwoot(): ChatwootContextValue | null {
  return useContext(ChatwootContext);
}

interface ChatwootProviderProps {
  websiteToken?: string;
  baseUrl?: string;
  children: React.ReactNode;
}

/**
 * Chatwoot chat widget provider
 * Hides default bubble; use custom trigger button
 */
export function ChatwootProvider({ websiteToken, baseUrl, children }: ChatwootProviderProps) {
  const [isReady, setIsReady] = useState(false);
  const readyRef = useRef(false);
  const user = useAuthStore((s) => s.user);

  const open = useCallback(() => {
    if (typeof window !== 'undefined' && window.$chatwoot) {
      window.$chatwoot.toggle('open');
    }
  }, []);

  const close = useCallback(() => {
    if (typeof window !== 'undefined' && window.$chatwoot) {
      window.$chatwoot.toggle('close');
    }
  }, []);

  const toggle = useCallback(() => {
    if (typeof window !== 'undefined' && window.$chatwoot) {
      window.$chatwoot.toggle();
    }
  }, []);

  const initWidget = useCallback(() => {
    if (readyRef.current) return;
    
    const attempt = () => {
      if (window.$chatwoot) {
        readyRef.current = true;
        setIsReady(true);

        // Set user info if logged in
        if (user) {
          window.$chatwoot.setUser(user.id, {
            name: user.full_name || user.phone,
            email: user.email || undefined,
            phone_number: user.phone,
          });
        }
      } else {
        setTimeout(attempt, 100);
      }
    };
    
    attempt();
  }, [user]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      initWidget();
    }
  }, [initWidget]);

  if (!websiteToken?.trim() || !baseUrl?.trim()) {
    return <>{children}</>;
  }

  const scriptContent = `
    (function(d,t) {
      var BASE_URL="${baseUrl}";
      var g=d.createElement(t),s=d.getElementsByTagName(t)[0];
      g.src=BASE_URL+"/packs/js/sdk.js";
      g.defer = true;
      g.async = true;
      s.parentNode.insertBefore(g,s);
      g.onload=function(){
        window.chatwootSettings = {
          hideMessageBubble: true,
          position: "right",
          locale: "fa",
          type: "standard"
        };
        window.chatwootSDK.run({
          websiteToken: '${websiteToken}',
          baseUrl: BASE_URL
        });
      }
    })(document,"script");
  `;

  return (
    <ChatwootContext.Provider value={{ open, close, toggle, isReady }}>
      <Script
        id="chatwoot-widget"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: scriptContent }}
        onLoad={initWidget}
      />
      {children}
    </ChatwootContext.Provider>
  );
}
