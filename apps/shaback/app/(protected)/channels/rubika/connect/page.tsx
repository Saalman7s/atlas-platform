'use client';

import { useEffect, useState } from 'react';
import { Copy, Info, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConnectShell, type ConnectStep } from '../../components/connect-shell';
import { ConnectSidebar } from '../../components/connect-sidebar';
import { ConnectSuccessState } from '../../components/connect-success-state';
import { ConnectErrorBox } from '../../components/connect-error-box';
import { useChannelConnect } from '../../components/use-channel-connect';
import { useRubikaConnectSession } from './use-rubika-connect-session';

export const dynamic = 'force-dynamic';

function getSteps(t: TFunction): ConnectStep[] {
  return [
    { id: 1, title: t('channels.platforms.rubika.connect.steps.addAssistant.title'), desc: t('channels.platforms.rubika.connect.steps.addAssistant.desc') },
    { id: 2, title: t('channels.platforms.rubika.connect.steps.sendCode.title'), desc: t('channels.platforms.rubika.connect.steps.sendCode.desc') },
    { id: 3, title: t('channels.platforms.rubika.connect.steps.confirm.title'), desc: t('channels.platforms.rubika.connect.steps.confirm.desc') },
  ];
}

function getTips(t: TFunction): string[] {
  return [
    t('channels.platforms.rubika.connect.tips.assistantMustBeAdmin'),
    t('channels.platforms.rubika.connect.tips.assistantNeedsSendAccess'),
    t('channels.platforms.rubika.connect.tips.autoDetectsChannelId'),
    t('channels.platforms.rubika.connect.tips.scheduleAfterConnect'),
  ];
}

function getSecurity(t: TFunction): string[] {
  return [
    t('channels.platforms.rubika.connect.security.assistantForPostingOnly'),
    t('channels.platforms.rubika.connect.security.noExtraAccess'),
    t('channels.platforms.rubika.connect.security.dataSafe'),
  ];
}

function getFaqItems(t: TFunction) {
  return [
    {
      title: t('channels.platforms.rubika.connect.faq.whereToFindAssistant.title'),
      text: t('channels.platforms.rubika.connect.faq.whereToFindAssistant.text'),
    },
    {
      title: t('channels.platforms.rubika.connect.faq.whySendCode.title'),
      text: t('channels.platforms.rubika.connect.faq.whySendCode.text'),
    },
    {
      title: t('channels.platforms.rubika.connect.faq.whyNotConnecting.title'),
      text: t('channels.platforms.rubika.connect.faq.whyNotConnecting.text'),
    },
    {
      title: t('channels.platforms.rubika.connect.faq.dataAccess.title'),
      text: t('channels.platforms.rubika.connect.faq.dataAccess.text'),
    },
  ];
}

function formatRemaining(expiresAt: number | null): string {
  if (!expiresAt) return '';
  const remainingMs = expiresAt - Date.now();
  if (remainingMs <= 0) return '۰:۰۰';
  const totalSeconds = Math.floor(remainingMs / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function RubikaConnectPage() {
  const { t } = useTranslation();
  const {
    connecting,
    error: connectError,
    connected,
    createdChannelId,
    channelInfo,
    connect,
  } = useChannelConnect('rubika');

  const session = useRubikaConnectSession();

  const [step, setStep] = useState(1);
  const [channelName, setChannelName] = useState('');
  const [remainingLabel, setRemainingLabel] = useState('');

  const handleStartSession = async () => {
    await session.start();
    setStep(2);
  };

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(`@ShabackBot ${session.code}`);
    toast.success(t('channels.platforms.rubika.connect.codeCopied'));
  };

  useEffect(() => {
    if (session.status === 'matched' && step === 2) {
      setStep(3);
    }
  }, [session.status, step]);

  useEffect(() => {
    if (step !== 2 || session.status !== 'pending') return;
    setRemainingLabel(formatRemaining(session.expiresAt));
    const interval = setInterval(() => {
      setRemainingLabel(formatRemaining(session.expiresAt));
    }, 1000);
    return () => clearInterval(interval);
  }, [step, session.status, session.expiresAt]);

  const handleConnect = async () => {
    if (!session.matched) return;
    await connect({
      channel_name: channelName || session.matched.channelTitle || session.matched.channelUsername || '',
      channel_id: session.matched.chatId,
    });
  };

  const finalChannelName =
    channelInfo?.channel_name ||
    channelName ||
    session.matched?.channelTitle ||
    session.matched?.channelUsername ||
    '';

  return (
    <ConnectShell
      title={t('channels.platforms.rubika.connect.title')}
      description={t('channels.platforms.rubika.connect.description')}
      logo="rubika.svg"
      logoAlt={t('channels.shared.platforms.rubika')}
      steps={getSteps(t)}
      activeStep={step}
      sidebar={
        <ConnectSidebar tips={getTips(t)} security={getSecurity(t)} faq={getFaqItems(t)} />
      }
    >
      {/* ── مرحله ۱: افزودن دستیار ── */}
      {step === 1 && (
        <Card className="border-0 shadow-none">
          <CardContent className="space-y-5 px-0">
            <div className="rounded-lg border border-amber-200/60 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-900/10 p-4 text-sm space-y-2">
              <p className="font-medium text-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Info className="size-4" />
                  {t('channels.platforms.rubika.connect.important')}
                </span>
              </p>
              <p className="text-muted-foreground">
                {t('channels.platforms.rubika.connect.addAssistantPrefix')}{' '}
                <span className="font-mono font-medium text-foreground bg-muted/60 px-1.5 py-0.5 rounded">
                  @ShabackBot
                </span>{' '}
                {t('channels.platforms.rubika.connect.addAssistantAsAdmin')} <strong>{t('channels.platforms.rubika.connect.admin')}</strong>{' '}
                {t('channels.platforms.rubika.connect.andGrantAccess')}{' '}
                <strong>{t('channels.platforms.rubika.connect.sendMessage')}</strong>{' '}
                {t('channels.platforms.rubika.connect.toIt')}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="channel_name">{t('channels.platforms.rubika.connect.channelNameOptional')}</Label>
              <Input
                id="channel_name"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                placeholder={t('channels.platforms.rubika.connect.channelNamePlaceholder')}
              />
            </div>

            {session.error && <ConnectErrorBox message={session.error} />}

            <div className="flex justify-end pt-2 border-t border-border">
              <Button onClick={handleStartSession}>{t('channels.platforms.rubika.connect.nextStep')}</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── مرحله ۲: ارسال کد تایید ── */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="rounded-lg border border-blue-200/60 bg-blue-50/50 dark:border-blue-900/40 dark:bg-blue-900/10 p-4 text-sm space-y-3">
            <p className="font-medium text-foreground">{t('channels.platforms.rubika.connect.sendThisMessage')}</p>
            <div className="flex items-center gap-2">
              <span className="text-base font-semibold bg-muted/70 px-3 py-1.5 rounded-lg">
                @ShabackBot {session.code || '...'}
              </span>
              <Button size="sm" variant="outline" onClick={handleCopyCode} disabled={!session.code}>
                <Copy className="size-3.5" />
                {t('channels.platforms.rubika.connect.copy')}
              </Button>
            </div>
            <p className="text-muted-foreground text-xs">
              {t('channels.platforms.rubika.connect.autoDetectHint')}
            </p>
          </div>

          {session.status === 'pending' && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                {t('channels.platforms.rubika.connect.waitingForMessage')}
              </span>
              <span className="font-mono">{remainingLabel}</span>
            </div>
          )}

          {session.status === 'expired' && (
            <div className="space-y-3">
              <ConnectErrorBox message={t('channels.platforms.rubika.connect.codeExpired')} />
              <Button variant="outline" onClick={handleStartSession}>
                <RefreshCw className="size-4" />
                {t('channels.platforms.rubika.connect.newCode')}
              </Button>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <Button variant="outline" onClick={() => setStep(1)}>
              {t('channels.platforms.rubika.connect.previousStep')}
            </Button>
          </div>
        </div>
      )}

      {/* ── مرحله ۳: تایید اتصال ── */}
      {step === 3 && (
        <div className="space-y-5">
          {!connected ? (
            <>
              <div className="rounded-lg border border-blue-200/60 bg-blue-50/50 dark:border-blue-900/40 dark:bg-blue-900/10 p-4 text-sm space-y-2">
                <p className="font-medium text-foreground">{t('channels.platforms.rubika.connect.channelFound')}</p>
                <p className="text-muted-foreground">
                  {t('channels.platforms.rubika.connect.channelPrefix')}{' '}
                  <span className="font-medium text-foreground">
                    {session.matched?.channelTitle || session.matched?.channelUsername || t('channels.platforms.rubika.connect.identified')}
                  </span>{' '}
                  {t('channels.platforms.rubika.connect.channelIdentifiedSuffix')}
                </p>
              </div>

              {connectError && <ConnectErrorBox message={connectError} />}

              <div className="flex items-center justify-between pt-2 border-t border-border">
                <Button variant="outline" onClick={() => setStep(2)}>
                  {t('channels.platforms.rubika.connect.previousStep')}
                </Button>
                <Button onClick={handleConnect} disabled={connecting}>
                  {connecting && <Loader2 className="size-4 animate-spin" />}
                  {connecting ? t('channels.platforms.rubika.connect.connecting') : t('channels.platforms.rubika.connect.testConnection')}
                </Button>
              </div>
            </>
          ) : (
            <ConnectSuccessState
              channelName={finalChannelName}
              ctas={[
                { href: '/channels', label: t('channels.platforms.rubika.connect.viewChannels'), variant: 'outline' },
                { href: `/channels/${createdChannelId}`, label: t('channels.platforms.rubika.connect.goToChannel') },
              ]}
            />
          )}
        </div>
      )}
    </ConnectShell>
  );
}
