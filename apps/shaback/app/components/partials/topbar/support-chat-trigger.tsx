'use client';

import { useRouter } from 'next/navigation';
import { MessageCircleMore } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useGoftino } from '@/providers/goftino-provider';

interface SupportChatTriggerProps {
  className?: string;
}

/** Support chat button in header. Opens Goftino when configured, else navigates to support page. */
export function SupportChatTrigger({ className }: SupportChatTriggerProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const goftino = useGoftino();

  const handleClick = () => {
    if (goftino) {
      goftino.open();
    } else {
      router.push('/account/support');
    }
  };

  return (
    <Button
      variant="ghost"
      mode="icon"
      shape="circle"
      className={className}
      onClick={handleClick}
      aria-label={t('support.trigger.ariaLabel')}
    >
      <MessageCircleMore className="size-4.5!" />
    </Button>
  );
}

