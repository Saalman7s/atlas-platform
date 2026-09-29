'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

interface SupportChatContextValue {
  isOpen: boolean;
  openChat: () => void;
  closeChat: () => void;
  setIsOpen: (open: boolean) => void;
}

const SupportChatContext = createContext<SupportChatContextValue | null>(null);

export function useSupportChat() {
  const context = useContext(SupportChatContext);
  if (!context) {
    throw new Error('useSupportChat must be used within SupportChatProvider');
  }
  return context;
}

interface SupportChatProviderProps {
  children: ReactNode;
}

export function SupportChatProvider({ children }: SupportChatProviderProps) {
  const [isOpen, setIsOpen] = useState(false);

  const openChat = () => setIsOpen(true);
  const closeChat = () => setIsOpen(false);

  return (
    <SupportChatContext.Provider value={{ isOpen, openChat, closeChat, setIsOpen }}>
      {children}
    </SupportChatContext.Provider>
  );
}
