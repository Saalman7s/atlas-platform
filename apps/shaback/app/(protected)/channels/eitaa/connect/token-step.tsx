'use client';

import { ExternalLink as ExternalLinkComponent } from '@/components/common/external-link';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
  XCircle,
  Clipboard,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface TokenStepProps {
  token: string;
  onTokenChange: (value: string) => void;
  tokenChecking: boolean;
  tokenValid: boolean;
  tokenMsg: string;
  botInfo: Record<string, any> | null;
  onVerifyAndContinue: () => void;
}

export function TokenStep({
  token,
  onTokenChange,
  tokenChecking,
  tokenValid,
  tokenMsg,
  botInfo,
  onVerifyAndContinue,
}: TokenStepProps) {
  const { t } = useTranslation();
  const handlePasteToken = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) onTokenChange(text.trim());
    } catch {
      // clipboard not available in some browsers
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-border/60 bg-muted/30 p-4 space-y-3">
        <p className="text-sm font-medium">
          {t('channels.platforms.eitaa.connect.tokenStep.intro')}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <ExternalLinkComponent
              href="https://eitaayar.ir/register"
              className="inline-flex items-center gap-1.5"
            >
              <ExternalLink className="size-3.5" />
              {t('channels.platforms.eitaa.connect.tokenStep.registerLink')}
            </ExternalLinkComponent>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <ExternalLinkComponent
              href="https://eitaayar.ir/login"
              className="inline-flex items-center gap-1.5"
            >
              <ExternalLink className="size-3.5" />
              {t('channels.platforms.eitaa.connect.tokenStep.loginLink')}
            </ExternalLinkComponent>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <ExternalLinkComponent
              href="https://eitaayar.ir/admin/api"
              className="inline-flex items-center gap-1.5"
            >
              <ExternalLink className="size-3.5" />
              {t('channels.platforms.eitaa.connect.tokenStep.apiPageLink')}
            </ExternalLinkComponent>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {t('channels.platforms.eitaa.connect.tokenStep.copyHintPrefix')}{' '}
          <span className="font-medium text-foreground">
            Click to copy token
          </span>{' '}
          {t('channels.platforms.eitaa.connect.tokenStep.copyHintSuffix')}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="token">
          {t('channels.platforms.eitaa.connect.tokenStep.tokenLabel')} <span className="text-destructive">*</span>
        </Label>
        <div className="flex gap-2">
          <Input
            id="token"
            type="password"
            dir="ltr"
            placeholder={t('channels.platforms.eitaa.connect.tokenStep.tokenPlaceholder')}
            value={token}
            onChange={(e) => onTokenChange(e.target.value)}
            className="flex-1"
            onKeyDown={(e) => e.key === 'Enter' && onVerifyAndContinue()}
          />
          <Button
            variant="outline"
            size="icon"
            type="button"
            title={t('channels.platforms.eitaa.connect.tokenStep.pasteFromClipboard')}
            onClick={handlePasteToken}
          >
            <Clipboard className="size-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {t('channels.platforms.eitaa.connect.tokenStep.tokenHint')}
        </p>
      </div>

      {tokenMsg && !tokenValid && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/50 bg-red-50 dark:bg-red-950/30 p-3 text-sm font-medium text-red-700 dark:text-red-400">
          <XCircle className="size-4 shrink-0" />
          <span className="flex-1">{tokenMsg}</span>
        </div>
      )}

      {tokenValid && (
        <div className="flex items-center gap-2 rounded-lg border border-green-500/50 bg-green-50 dark:bg-green-950/30 p-3 text-sm font-medium text-green-700 dark:text-green-400">
          <CheckCircle2 className="size-4 shrink-0" />
          <span className="flex-1">{tokenMsg}</span>
          {botInfo && (
            <span className="text-xs text-muted-foreground">
              {botInfo.first_name || botInfo.username || ''}
            </span>
          )}
        </div>
      )}

      <div className="flex justify-end pt-2 border-t border-border">
        <Button
          type="button"
          size="lg"
          variant="primary"
          className="w-full sm:w-auto"
          onClick={onVerifyAndContinue}
          disabled={!token.trim() || tokenChecking}
        >
          {tokenChecking ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          {tokenChecking ? t('channels.platforms.eitaa.connect.tokenStep.checking') : t('channels.platforms.eitaa.connect.tokenStep.verifyAndContinue')}
        </Button>
      </div>
    </div>
  );
}
