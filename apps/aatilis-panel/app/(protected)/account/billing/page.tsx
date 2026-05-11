'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { useAccount } from '@/hooks/useAPI';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading } from '@/layouts/main/components/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ShoppingCart } from 'lucide-react';

function toJalali(date: string | Date | null | undefined): string {
  if (!date) return '—';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(date));
  } catch {
    return String(date);
  }
}

function isPlanExpired(expiresAt: string | null | undefined): boolean {
  if (!expiresAt) return false;
  return new Date(expiresAt) < new Date();
}

export default function AccountBillingPage() {
  const { t } = useTranslation();
  const { data: account, isLoading } = useAccount();

  const sub = account?.subscription;

  const planNames: Record<string, string> = {
    BASIC: t('pages.account.plans.BASIC'),
    GROWTH: t('pages.account.plans.GROWTH'),
    PRO: t('pages.account.plans.PRO'),
    ENTERPRISE: t('pages.account.plans.ENTERPRISE'),
  };

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading
            title={t('pages.account.billing')}
            description={t('pages.account.billingDescription')}
          />
        </Toolbar>
      </Container>

      <Container>
        <div className="max-w-2xl">
          {isLoading ? (
            <Card>
              <CardContent className="pt-6 space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-4 w-full" />
                ))}
              </CardContent>
            </Card>
          ) : !sub ? (
            <Card>
              <CardContent className="pt-10 pb-10 flex flex-col items-center gap-4 text-center">
                <ShoppingCart className="w-12 h-12 text-muted-foreground" />
                <p className="text-lg font-medium">{t('pages.account.noSubscription')}</p>
                <Button asChild>
                  <Link href="#">
                    {t('pages.account.noSubscriptionCta')}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>{t('pages.account.currentPlan')}</CardTitle>
              </CardHeader>
              <CardContent>
                <table className="w-full text-sm">
                  <tbody className="divide-y">
                    <tr>
                      <td className="py-3 w-40 text-muted-foreground">{t('pages.account.currentPlan')}</td>
                      <td className="py-3">
                        <Badge variant="outline" className="font-semibold text-base px-3 py-1">
                          {planNames[sub.plan] ?? sub.plan}
                        </Badge>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 text-muted-foreground">{t('pages.account.planStatus')}</td>
                      <td className="py-3">
                        {sub.isActive && !isPlanExpired(sub.expiresAt) ? (
                          <Badge className="bg-green-100 text-green-700 border-green-200">
                            {t('pages.account.planActive')}
                          </Badge>
                        ) : (
                          <Badge variant="destructive">
                            {t('pages.account.planExpired')}
                          </Badge>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 text-muted-foreground">{t('pages.account.planExpiry')}</td>
                      <td className="py-3">{toJalali(sub.expiresAt)}</td>
                    </tr>
                    <tr>
                      <td className="py-3 text-muted-foreground">{t('pages.account.sitesLimit')}</td>
                      <td className="py-3">
                        {sub.sitesUsed} / {sub.sitesLimit} {t('pages.sites.title').toLowerCase()}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 text-muted-foreground">{t('pages.account.diskQuota')}</td>
                      <td className="py-3">
                        {sub.diskUsed.toLocaleString('fa-IR')} / {sub.diskQuota.toLocaleString('fa-IR')} {t('pages.account.mb')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </div>
      </Container>
    </Fragment>
  );
}
