'use client';

import { ExternalLink as ExternalLinkComponent } from '@/components/common/external-link';
import { CheckCircle2, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

interface PanelStepProps {
  channelId: string;
  peerWindowOpened: boolean;
  onPeerWindowOpened: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function PanelStep({
  channelId,
  peerWindowOpened,
  onPeerWindowOpened,
  onPrev,
  onNext,
}: PanelStepProps) {
  const { t } = useTranslation();
  const cleanUsername = channelId.startsWith('@')
    ? channelId.slice(1)
    : channelId;

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-blue-200/60 bg-blue-50/50 dark:border-blue-900/40 dark:bg-blue-900/10 p-4 space-y-3">
        <p className="text-sm font-semibold">{t('channels.platforms.eitaa.connect.panelStep.registerTitle')}</p>
        <p className="text-sm text-muted-foreground">
          {t('channels.platforms.eitaa.connect.panelStep.registerHint')}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant={peerWindowOpened ? 'outline' : 'primary'}
            size="lg"
            disabled={!channelId.trim()}
            asChild
          >
            <ExternalLinkComponent
              href={
                cleanUsername
                  ? `https://eitaayar.ir/admin/peer/add?peer_id=${cleanUsername}`
                  : 'https://eitaayar.ir/admin/peer/add'
              }
              onClick={onPeerWindowOpened}
              className="inline-flex items-center gap-2"
            >
              <ExternalLink className="size-4" />
              {peerWindowOpened ? t('channels.platforms.eitaa.connect.panelStep.reopenWindow') : t('channels.platforms.eitaa.connect.panelStep.registerButton')}
            </ExternalLinkComponent>
          </Button>
          {peerWindowOpened && (
            <span className="flex items-center gap-1.5 text-sm text-success">
              <CheckCircle2 className="size-4" />
              {t('channels.platforms.eitaa.connect.panelStep.windowOpened')}
            </span>
          )}
        </div>
        {peerWindowOpened && (
          <p className="text-xs text-muted-foreground">
            {t('channels.platforms.eitaa.connect.panelStep.closeWindowHint')}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-border">
        <Button type="button" variant="outline" onClick={onPrev}>
          {t('channels.platforms.rubika.connect.previousStep')}
        </Button>
        <Button type="button" size="lg" variant="primary" onClick={onNext}>
          {t('channels.platforms.rubika.connect.nextStep')}
        </Button>
      </div>
    </div>
  );
}
