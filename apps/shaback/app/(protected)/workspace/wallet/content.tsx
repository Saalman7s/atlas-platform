// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/invite-a-friend/content.tsx (closest two-column shell — Metronic has no dedicated wallet template)
'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { CreditCard, MessageCircle, ShieldCheck } from 'lucide-react';
import {
  HighlightedPosts,
  HighlightedPostsItems,
} from '@/app/components/partials/common/highlighted-posts';
import { appToast } from '@/components/common/app-toast';
import { ContentLoader } from '@/components/common/content-loader';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { WalletBalanceCard } from './components/wallet-balance-card';
import { WalletTransactions } from './components/wallet-transactions';

export function WorkspaceWalletContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  useEffect(() => {
    const payment = searchParams.get('payment');
    if (payment === 'success') {
      appToast.success(t('workspace.wallet.content.topupSuccess'));
      router.replace('/workspace/wallet');
    } else if (payment === 'failed') {
      appToast.error(t('workspace.wallet.content.topupFailed'));
      router.replace('/workspace/wallet');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const posts: HighlightedPostsItems = [
    {
      icon: CreditCard,
      title: t('workspace.wallet.content.highlights.instant.title'),
      summary: t('workspace.wallet.content.highlights.instant.summary'),
      path: '#',
    },
    {
      icon: MessageCircle,
      title: t('workspace.wallet.content.highlights.baleh.title'),
      summary: t('workspace.wallet.content.highlights.baleh.summary'),
      path: '#',
    },
    {
      icon: ShieldCheck,
      title: t('workspace.wallet.content.highlights.ledger.title'),
      summary: t('workspace.wallet.content.highlights.ledger.summary'),
      path: '#',
    },
  ];

  if (workspaces.length > 0 && !activeWorkspaceId) {
    return <ContentLoader className="h-64" />;
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
      <div className="col-span-2">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <WalletBalanceCard workspaceId={activeWorkspaceId} />
          <WalletTransactions workspaceId={activeWorkspaceId} />
        </div>
      </div>
      <div className="col-span-1">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <HighlightedPosts posts={posts} />
        </div>
      </div>
    </div>
  );
}
