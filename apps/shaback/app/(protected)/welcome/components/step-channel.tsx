'use client';

import { useRouter } from 'next/navigation';
import { Plug, SkipForward } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toAbsoluteUrl } from '@/lib/helpers';
import { getChannels } from './onboarding-wizard-shared';

export interface StepChannelProps {
  onNext: () => void;
  onSkip: () => void;
}

export function StepChannel({ onNext, onSkip }: StepChannelProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const CHANNELS = getChannels(t);

  const handleChannel = (ch: typeof CHANNELS[0]) => {
    if (!ch.available || !ch.path) return;
    router.push(`${ch.path}?onboarding=1`);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Plug className="size-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-mono">{t('welcome.stepChannel.title')}</h3>
          <p className="text-xs text-muted-foreground">
            {t('welcome.stepChannel.description')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {CHANNELS.map((ch) => (
          <button
            key={ch.id}
            onClick={() => handleChannel(ch)}
            disabled={!ch.available}
            className={cn(
              'relative flex flex-col items-center gap-2 p-3 rounded-xl border transition-all',
              ch.available
                ? 'border-border hover:border-primary hover:bg-primary/5 cursor-pointer'
                : 'border-border/50 opacity-50 cursor-not-allowed',
            )}
          >
            <img
              src={toAbsoluteUrl(`/media/brand-logos/${ch.logo}`)}
              alt={ch.name}
              className="size-8 object-contain"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
            <span className="text-xs font-medium text-mono">{ch.name}</span>
            {!ch.available && (
              <Badge variant="secondary" size="sm" className="absolute -top-1.5 -end-1.5 text-[9px] px-1">
                {t('welcome.stepChannel.comingSoon')}
              </Badge>
            )}
          </button>
        ))}
      </div>

      <Button variant="ghost" onClick={onSkip} className="w-full gap-2 text-muted-foreground">
        <SkipForward className="size-4" />
        {t('welcome.stepChannel.skipButton')}
      </Button>
    </div>
  );
}
