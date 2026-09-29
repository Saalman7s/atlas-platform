'use client';

import { Maximize2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface BotStepProps {
  channelId: string;
  onChannelIdChange: (value: string) => void;
  onPrev: () => void;
  onNext: () => void;
}

export function BotStep({
  channelId,
  onChannelIdChange,
  onPrev,
  onNext,
}: BotStepProps) {
  const { t } = useTranslation();
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-amber-200/60 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-900/10 p-4 space-y-3">
        <p className="text-sm font-semibold">{t('channels.platforms.eitaa.connect.botStep.addBotTitle')}</p>
        <p className="text-sm text-muted-foreground">
          {t('channels.platforms.eitaa.connect.botStep.botPrefix')}{' '}
          <span className="font-mono font-medium text-foreground bg-muted/60 px-1.5 py-0.5 rounded">
            @sender
          </span>{' '}
          {t('channels.platforms.eitaa.connect.botStep.asAdmin')} <strong>{t('channels.platforms.rubika.connect.admin')}</strong>{' '}
          {t('channels.platforms.eitaa.connect.botStep.addBotSuffix')}
        </p>
        {/* ویدیو آموزشی */}
        <div className="relative rounded-lg overflow-hidden border border-amber-200/60 bg-black aspect-video group">
          <video
            id="sender-video"
            src="https://eitaayar.ir/assets/download/sender_admin.mp4"
            controls
            preload="metadata"
            className="w-full h-full"
            title={t('channels.platforms.eitaa.connect.botStep.videoTitle')}
          />
          <button
            type="button"
            onClick={() => {
              const video = document.getElementById(
                'sender-video',
              ) as HTMLVideoElement;
              if (video.requestFullscreen) {
                video.requestFullscreen();
              }
            }}
            className="absolute top-2 left-2 size-8 rounded-md bg-black/60 hover:bg-black/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            title={t('channels.platforms.eitaa.connect.botStep.fullscreen')}
          >
            <Maximize2 className="size-4" />
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          {t('channels.platforms.eitaa.connect.botStep.videoHint')}
        </p>
      </div>

      {/* آیدی کانال */}
      <div className="space-y-2">
        <Label htmlFor="channel_id">
          {t('channels.platforms.eitaa.connect.botStep.channelIdLabel')} <span className="text-destructive">*</span>
        </Label>
        <Input
          id="channel_id"
          dir="ltr"
          placeholder={t('channels.platforms.eitaa.connect.botStep.channelIdPlaceholder')}
          value={channelId}
          onChange={(e) => onChannelIdChange(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          {t('channels.platforms.eitaa.connect.botStep.channelIdHint')}
        </p>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-border">
        <Button type="button" variant="outline" onClick={onPrev}>
          {t('channels.platforms.rubika.connect.previousStep')}
        </Button>
        <Button
          type="button"
          size="lg"
          variant="primary"
          onClick={onNext}
          disabled={!channelId.trim()}
        >
          {t('channels.platforms.rubika.connect.nextStep')}
        </Button>
      </div>
    </div>
  );
}
