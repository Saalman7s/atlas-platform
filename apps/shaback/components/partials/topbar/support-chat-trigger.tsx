'use client';

import { MessageCircleMore } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSupport } from '@/lib/hooks/use-support';

interface SupportChatTriggerProps {
  className?: string;
}

/** Support chat button in header. Opens Goftino when configured, else navigates to support page. */
export function SupportChatTrigger({ className }: SupportChatTriggerProps) {
  const { openSupport } = useSupport();

  return (
    <Button
      variant="ghost"
      mode="icon"
      shape="circle"
      className={className}
      onClick={openSupport}
      aria-label="پشتیبانی و چت"
    >
      <MessageCircleMore className="size-4.5!" />
    </Button>
  );
}
