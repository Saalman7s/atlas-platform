'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Info, Loader2, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-handler';
import { Button } from '@/components/ui/button';
import { ConnectShell, type ConnectStep } from '../../components/connect-shell';
import { ConnectSidebar } from '../../components/connect-sidebar';
import { ConnectSuccessState } from '../../components/connect-success-state';
import { ConnectErrorBox } from '../../components/connect-error-box';
import { useChannelConnect } from '../../components/use-channel-connect';
import { TokenStep } from './token-step';
import { BotStep } from './bot-step';
import { PanelStep } from './panel-step';

export const dynamic = 'force-dynamic';

function getSteps(t: TFunction): ConnectStep[] {
  return [
    { id: 1, title: t('channels.platforms.eitaa.connect.mainSteps.token.title'), desc: t('channels.platforms.eitaa.connect.mainSteps.token.desc') },
    { id: 2, title: t('channels.platforms.eitaa.connect.mainSteps.addBot.title'), desc: t('channels.platforms.eitaa.connect.mainSteps.addBot.desc') },
    { id: 3, title: t('channels.platforms.eitaa.connect.mainSteps.registerPanel.title'), desc: t('channels.platforms.eitaa.connect.mainSteps.registerPanel.desc') },
    { id: 4, title: t('channels.platforms.eitaa.connect.mainSteps.confirm.title'), desc: t('channels.platforms.eitaa.connect.mainSteps.confirm.desc') },
  ];
}

function getTips(t: TFunction): string[] {
  return [
    t('channels.platforms.eitaa.connect.tips.addBotBeforeTest'),
    t('channels.platforms.eitaa.connect.tips.registeredInPanel'),
    t('channels.platforms.eitaa.connect.tips.enterUsername'),
    t('channels.platforms.eitaa.connect.tips.scheduleAfterConnect'),
  ];
}

function getSecurity(t: TFunction): string[] {
  return [
    t('channels.platforms.eitaa.connect.security.tokenForPostingOnly'),
    t('channels.platforms.eitaa.connect.security.sensitiveDataAdminsOnly'),
    t('channels.platforms.eitaa.connect.security.updateTokenBothPlaces'),
  ];
}

function getFaqItems(t: TFunction) {
  return [
    {
      title: t('channels.platforms.eitaa.connect.faq.whereToGetToken.title'),
      text: t('channels.platforms.eitaa.connect.faq.whereToGetToken.text'),
    },
    {
      title: t('channels.platforms.eitaa.connect.faq.whyNotConnecting.title'),
      text: t('channels.platforms.eitaa.connect.faq.whyNotConnecting.text'),
    },
    {
      title: t('channels.platforms.eitaa.connect.faq.canChangeToken.title'),
      text: t('channels.platforms.eitaa.connect.faq.canChangeToken.text'),
    },
    {
      title: t('channels.platforms.eitaa.connect.faq.dataAccess.title'),
      text: t('channels.platforms.eitaa.connect.faq.dataAccess.text'),
    },
  ];
}

export default function EitaaConnectPage() {
  const { t } = useTranslation();
  const {
    activeWorkspaceId,
    workspaceError,
    fetchWorkspaces,
    connecting,
    error: connectError,
    connected,
    createdChannelId,
    channelInfo,
    connect,
  } = useChannelConnect('eitaa');

  const [step, setStep] = useState(1);

  // Step 1
  const [token, setToken] = useState('');
  const [tokenChecking, setTokenChecking] = useState(false);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenMsg, setTokenMsg] = useState('');
  const [botInfo, setBotInfo] = useState<Record<string, any> | null>(null);

  // Step 2/3
  const [channelId, setChannelId] = useState('');
  const [peerWindowOpened, setPeerWindowOpened] = useState(false);

  const handleTokenChange = (value: string) => {
    setToken(value);
    setTokenValid(false);
    setTokenMsg('');
    setBotInfo(null);
  };

  const handleVerifyAndContinue = async () => {
    if (!token.trim()) return;
    setTokenChecking(true);
    setTokenMsg('');
    try {
      const { data } = await api.post('/api/v1/channels/eitaa/check-token', {
        token: token.trim(),
      });
      setTokenValid(data.valid);
      setTokenMsg(data.message);
      if (data.valid) {
        setBotInfo(data.bot_info ?? null);
        setStep(2);
      }
    } catch (err: any) {
      setTokenValid(false);
      setTokenMsg(getErrorMessage(err, t('channels.platforms.eitaa.connect.tokenVerifyError')));
    } finally {
      setTokenChecking(false);
    }
  };

  const handleConnect = async () => {
    const username = channelId.startsWith('@') ? channelId.slice(1) : undefined;
    await connect({
      channel_name: channelId,
      channel_username: username,
      channel_id: channelId,
      access_token: token.trim(),
    });
  };

  const channelName = channelInfo?.channel_name || channelId;
  const hasLogo = !!channelInfo?.has_logo;

  return (
    <ConnectShell
      title={t('channels.platforms.eitaa.connect.title')}
      description={t('channels.platforms.eitaa.connect.description')}
      logo="eitaa.svg"
      logoAlt={t('channels.shared.platforms.eitaa')}
      steps={getSteps(t)}
      activeStep={step}
      sidebar={
        <ConnectSidebar tips={getTips(t)} security={getSecurity(t)} faq={getFaqItems(t)} />
      }
    >
      {step === 1 && (
        <TokenStep
          token={token}
          onTokenChange={handleTokenChange}
          tokenChecking={tokenChecking}
          tokenValid={tokenValid}
          tokenMsg={tokenMsg}
          botInfo={botInfo}
          onVerifyAndContinue={handleVerifyAndContinue}
        />
      )}

      {step === 2 && (
        <BotStep
          channelId={channelId}
          onChannelIdChange={setChannelId}
          onPrev={() => setStep(1)}
          onNext={() => setStep(3)}
        />
      )}

      {step === 3 && (
        <PanelStep
          channelId={channelId}
          peerWindowOpened={peerWindowOpened}
          onPeerWindowOpened={() => setPeerWindowOpened(true)}
          onPrev={() => setStep(2)}
          onNext={() => setStep(4)}
        />
      )}

      {step === 4 && (
        <div className="space-y-5">
          {!connected ? (
            <>
              <div className="rounded-lg border border-border/60 bg-muted/30 p-4 space-y-3">
                <p className="text-sm font-medium">{t('channels.platforms.eitaa.connect.summaryTitle')}</p>
                <div className="space-y-1.5 text-sm">
                  <div className="flex gap-3">
                    <span className="min-w-24 text-muted-foreground">
                      {t('channels.platforms.eitaa.connect.tokenSummaryLabel')}
                    </span>
                    <span dir="ltr" className="font-mono text-xs text-foreground">
                      {token.slice(0, 8)}•••••
                    </span>
                  </div>
                  <div className="flex gap-3">
                    <span className="min-w-24 text-muted-foreground">
                      {t('channels.platforms.eitaa.connect.channelIdSummaryLabel')}
                    </span>
                    <span dir="ltr" className="font-mono text-xs text-foreground">
                      {channelId}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-sm text-muted-foreground">
                {t('channels.platforms.eitaa.connect.confirmHint')}
              </p>

              {connectError && <ConnectErrorBox message={connectError} />}

              {!activeWorkspaceId && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200/60 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-900/10 p-3 text-sm">
                  {workspaceError ? (
                    <XCircle className="size-4 mt-0.5 shrink-0 text-destructive" />
                  ) : (
                    <Loader2 className="size-4 mt-0.5 shrink-0 animate-spin text-amber-600" />
                  )}
                  <div className="flex-1 space-y-2">
                    <span>
                      {workspaceError
                        ? t('channels.platforms.eitaa.connect.workspaceLoadError', { error: workspaceError })
                        : t('channels.platforms.eitaa.connect.workspaceLoading')}
                    </span>
                    {workspaceError && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fetchWorkspaces({ force: true })}
                      >
                        {t('channels.platforms.eitaa.connect.retry')}
                      </Button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-border">
                <Button
                  variant="outline"
                  onClick={() => setStep(3)}
                  disabled={connecting}
                >
                  {t('channels.platforms.rubika.connect.previousStep')}
                </Button>
                <Button
                  size="lg"
                  variant="primary"
                  onClick={handleConnect}
                  disabled={connecting || !activeWorkspaceId}
                >
                  {connecting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      {t('channels.platforms.rubika.connect.connecting')}
                    </>
                  ) : (
                    t('channels.platforms.eitaa.connect.connectAndVerify')
                  )}
                </Button>
              </div>
            </>
          ) : (
            <ConnectSuccessState
              channelName={channelName}
              extra={
                !hasLogo && (
                  <div className="flex items-start gap-3 rounded-lg border border-amber-200/60 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-900/10 p-4 text-sm">
                    <Info className="size-4 mt-0.5 text-amber-600 shrink-0" />
                    <div className="space-y-1.5">
                      <p className="font-medium text-foreground">
                        {t('channels.platforms.eitaa.connect.noLogoTitle')}
                      </p>
                      <p className="text-muted-foreground">
                        {t('channels.platforms.eitaa.connect.noLogoHint')}
                      </p>
                      {createdChannelId && (
                        <Button asChild variant="outline" size="sm" className="mt-2">
                          <Link href={`/channels/${createdChannelId}/edit`}>
                            {t('channels.platforms.eitaa.connect.uploadLogo')}
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                )
              }
              ctas={[
                { href: `/channels/${createdChannelId}`, label: t('channels.platforms.eitaa.connect.viewChannel') },
                { href: '/channels/all', label: t('channels.platforms.eitaa.connect.channelsList'), variant: 'outline' },
                { href: '/posts/create', label: t('channels.platforms.eitaa.connect.createNewPost'), variant: 'outline' },
              ]}
            />
          )}
        </div>
      )}
    </ConnectShell>
  );
}
