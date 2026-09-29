// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/components/demo2/components/my-balance.tsx (adapted — single balance value + top-up CTA, no chart since the wallet has no time-series data yet)
'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Wallet as WalletIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ContentLoader } from '@/components/common/content-loader';
import { useWalletBalance } from '@/hooks/use-wallet';
import { formatToman } from './wallet-utils';
import { WalletTopupDialog } from './wallet-topup-dialog';

interface WalletBalanceCardProps {
  workspaceId?: string | null;
}

export function WalletBalanceCard({ workspaceId }: WalletBalanceCardProps) {
  const { t } = useTranslation();
  const { data, isLoading } = useWalletBalance(workspaceId);
  const [topupOpen, setTopupOpen] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <WalletIcon className="size-4" />
          {t('workspace.wallet.balanceCard.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {isLoading ? (
          <ContentLoader className="h-12 w-40 justify-start" />
        ) : (
          <span className="text-3xl font-semibold text-mono">
            {formatToman(data?.balance, t)}
          </span>
        )}
        <Button variant="primary" onClick={() => setTopupOpen(true)}>
          {t('workspace.wallet.balanceCard.topupButton')}
        </Button>
      </CardContent>
      <WalletTopupDialog
        open={topupOpen}
        onOpenChange={setTopupOpen}
        workspaceId={workspaceId}
      />
    </Card>
  );
}
