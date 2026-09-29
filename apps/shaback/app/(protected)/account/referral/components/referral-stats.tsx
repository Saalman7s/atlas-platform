// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/invite-a-friend/components/invite-people.tsx
'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/axios';

interface ReferralStatsData {
  total_referrals: number;
  pending_referrals: number;
  active_referrals: number;
  converted_referrals: number;
  total_rewards_earned: number;
  available_wallet_balance: number;
  pending_wallet_balance: number;
  referral_code: string | null;
  referral_link: string | null;
}

export function ReferralStats() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<ReferralStatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await api.get('/api/v1/referrals/stats');
        setStats(response.data);
      } catch (error) {
        console.error('Failed to fetch referral stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t('account.referral.stats.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            {t('common.messages.loading')}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader id="referral_stats">
        <CardTitle>{t('account.referral.stats.title')}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="flex flex-col items-center justify-center p-5 bg-light rounded-lg border border-gray-200">
            <div className="text-3xl font-semibold text-gray-900 mb-1.5">
              {stats?.total_referrals || 0}
            </div>
            <div className="text-sm text-gray-700 font-medium">
              {t('account.referral.stats.totalReferrals')}
            </div>
          </div>
          <div className="flex flex-col items-center justify-center p-5 bg-warning-light rounded-lg border border-warning-clarity">
            <div className="text-3xl font-semibold text-warning mb-1.5">
              {stats?.active_referrals || 0}
            </div>
            <div className="text-sm text-warning-active font-medium">
              {t('account.referral.stats.pendingPurchase')}
            </div>
          </div>
          <div className="flex flex-col items-center justify-center p-5 bg-success-light rounded-lg border border-success-clarity">
            <div className="text-3xl font-semibold text-success mb-1.5">
              {stats?.converted_referrals || 0}
            </div>
            <div className="text-sm text-success-active font-medium">
              {t('account.referral.stats.purchased')}
            </div>
          </div>
          <div className="flex flex-col items-center justify-center p-5 bg-info-light rounded-lg border border-info-clarity">
            <div className="text-3xl font-semibold text-info mb-1.5">
              {(stats?.available_wallet_balance || 0).toLocaleString('fa-IR')}
            </div>
            <div className="text-sm text-info-active font-medium">
              {t('account.referral.stats.availableCredit')}
            </div>
            {!!stats?.pending_wallet_balance && (
              <div className="text-xs text-muted-foreground mt-1">
                {t('account.referral.stats.pendingCredit', {
                  amount: stats.pending_wallet_balance.toLocaleString('fa-IR'),
                })}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
