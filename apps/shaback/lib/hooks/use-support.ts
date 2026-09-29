'use client';

import { useSupportChat } from '@/providers/support-chat-provider';

/**
 * Hook to open support chat sheet.
 */
export function useSupport() {
  const { openChat } = useSupportChat();

  const openSupport = openChat;

  return { openSupport };
}
