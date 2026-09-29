'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import type { Avatar } from '@/app/components/partials/common/avatar-group';
import { AvatarGroup } from '@/app/components/partials/common/avatar-group';
import type { WorkspaceMember } from '@/types';
import { api } from '@/lib/axios';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { useBillingContext } from '@/app/(protected)/workspace/billing/shared/billing-context';
import {
  formatDateFa,
  formatPriceToman,
  toPlanDescription,
} from '@/app/(protected)/workspace/billing/shared/billing-utils';

interface ICompanyProfileItem {
  total: string;
  description: string;
}

type ICompanyProfileItems = Array<ICompanyProfileItem>;

const CompanyProfile = () => {
  const { t } = useTranslation();
  const { activeWorkspace, currentPlan, usage } = useBillingContext();

  const [members, setMembers] = useState<WorkspaceMember[]>([]);

  const endDate =
    activeWorkspace?.subscription_expires_at ??
    activeWorkspace?.subscription_next_billing_date;
  const remainingDays = endDate
    ? Math.max(
        0,
        Math.ceil((new Date(endDate).getTime() - Date.now()) / 86400000),
      )
    : null;
  const isExpired = remainingDays !== null && remainingDays <= 0;
  const isExpiringSoon =
    remainingDays !== null && remainingDays > 0 && remainingDays <= 15;

  const planBadge = (() => {
    if (!currentPlan)
      return { label: t('workspace.billing.enterprise.companyProfile.noPlanBadge'), variant: 'secondary' as const };
    if (isExpired)
      return {
        label: t('workspace.billing.enterprise.companyProfile.expiredBadge'),
        variant: 'destructive' as const,
      };
    if (isExpiringSoon)
      return {
        label: t('workspace.billing.enterprise.companyProfile.expiringSoonBadge', {
          days: remainingDays!.toLocaleString('fa-IR'),
        }),
        variant: 'warning' as const,
      };
    return { label: currentPlan.name, variant: 'success' as const };
  })();

  useEffect(() => {
    if (!activeWorkspace?.id) return;
    api
      .get<WorkspaceMember[]>(
        `/api/v1/workspaces/${activeWorkspace.id}/members/`,
      )
      .then((res) => setMembers(res.data))
      .catch(() => setMembers([]));
  }, [activeWorkspace?.id]);

  const avatarGroup: Avatar[] = members.slice(0, 3).map((m) => ({
    path: m.user_avatar_url ?? undefined,
    fallback: m.user_name?.[0]?.toUpperCase() ?? '?',
  }));
  const extraMembers = Math.max(0, usage.members - 3);
  if (extraMembers > 0) {
    avatarGroup.push({
      fallback: `+${extraMembers.toLocaleString('fa-IR')}`,
      variant: 'text-primary-foreground ring-background bg-green-500',
    });
  }

  const statistics: ICompanyProfileItems = [
    {
      total: currentPlan?.name ?? t('workspace.billing.enterprise.companyProfile.unknownPlanName'),
      description: t('workspace.billing.enterprise.companyProfile.activePlanLabel'),
    },
    {
      total: `${(currentPlan?.max_scheduled_posts ?? 0).toLocaleString('fa-IR')}`,
      description: t('workspace.billing.enterprise.companyProfile.maxScheduledPostsLabel'),
    },
    {
      total: `${(currentPlan?.max_channels ?? 0).toLocaleString('fa-IR')}`,
      description: t('workspace.billing.enterprise.companyProfile.maxChannelsLabel'),
    },
    {
      total: formatPriceToman(currentPlan?.price_monthly, t),
      description: t('workspace.billing.enterprise.companyProfile.monthlyPriceLabel'),
    },
    {
      total: formatDateFa(activeWorkspace?.updated_at),
      description: t('workspace.billing.enterprise.companyProfile.lastUpdateLabel'),
    },
  ];

  const renderItem = (statistic: ICompanyProfileItem, index: number) => {
    return (
      <div
        key={index}
        className="flex flex-col gap-1.5 px-2.75 py-2.25 border border-dashed border-input rounded-md"
      >
        <span className="text-mono text-sm leading-none font-medium">
          {statistic.total}
        </span>
        <span className="text-secondary-foreground text-xs">
          {statistic.description}
        </span>
      </div>
    );
  };

  const maxChannels = usage.maxChannels || currentPlan?.max_channels || 0;
  const maxUsers = usage.maxMembers || currentPlan?.max_users || 0;
  const usagePercent = usage.channelsPercent;

  return (
    <Card>
      <CardContent className="lg:py-7.5">
        <div className="flex flex-wrap gap-7.5">
          <div className="flex flex-col gap-3 items-center justify-center size-[140px] rounded-xl ring-1 ring-border bg-secondary-clarity">
            <img
              src={
                activeWorkspace?.logo_url ||
                toAbsoluteUrl('/media/brand-logos/cloud-one.svg')
              }
              className="size-[70px] object-cover rounded-xl"
              alt="workspace-logo"
            />
            <span className="text-sm font-semibold text-mono">
              {activeWorkspace?.name ?? t('workspace.billing.enterprise.companyProfile.defaultWorkspaceName')}
            </span>
          </div>
          <div className="flex flex-col gap-5 lg:gap-7.5 grow">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-2xl font-semibold text-mono">
                    {t('workspace.billing.enterprise.companyProfile.planTitle', {
                      plan: currentPlan?.name ?? t('workspace.billing.enterprise.companyProfile.defaultEnterprisePlanName'),
                    })}
                  </h2>
                  <Badge
                    size="md"
                    variant={planBadge.variant}
                    appearance="light"
                  >
                    {planBadge.label}
                  </Badge>
                </div>
                <p className="text-sm text-secondary-foreground">
                  {currentPlan
                    ? toPlanDescription(currentPlan, t)
                    : t('workspace.billing.enterprise.companyProfile.loadingPlanDescription')}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <Button variant="outline" asChild>
                  <Link href="/workspace/billing/history">{t('workspace.billing.enterprise.companyProfile.previousInvoices')}</Link>
                </Button>
                <Button
                  variant={
                    isExpired || isExpiringSoon ? 'destructive' : 'primary'
                  }
                  asChild
                >
                  <Link href="/workspace/billing/plans">
                    {isExpired || isExpiringSoon
                      ? t('workspace.billing.enterprise.companyProfile.renewPlan')
                      : t('workspace.billing.enterprise.companyProfile.upgradePlan')}
                  </Link>
                </Button>
              </div>
            </div>
            <div className="flex items-center flex-wrap gap-3 lg:gap-5">
              {statistics.map((statistic, index) => {
                return renderItem(statistic, index);
              })}
            </div>
            <div className="flex flex-wrap gap-6 lg:gap-12">
              <div className="flex flex-col gap-3.5 grow">
                <div className="text-sm text-secondary-foreground">
                  {t('workspace.billing.enterprise.companyProfile.channelsUsageLabel')}{' '}
                  <span className="text-sm font-medium text-mono">
                    {t('workspace.billing.enterprise.companyProfile.usedOfLabel', {
                      used: usage.channels.toLocaleString('fa-IR'),
                      max: maxChannels.toLocaleString('fa-IR'),
                    })}
                  </span>
                </div>
                <Slider value={[usagePercent]} max={100} step={1} disabled />
              </div>
              <div className="flex flex-col gap-2.5 lg:min-w-24 shrink-0 -mt-3 max-w-auto">
                <div className="text-sm font-medium text-secondary-foreground">
                  {t('workspace.billing.enterprise.companyProfile.membersLabel')}{' '}
                  <span className="text-sm font-semibold text-foreground">
                    {t('workspace.billing.enterprise.companyProfile.usedOfLabel', {
                      used: usage.members.toLocaleString('fa-IR'),
                      max: maxUsers.toLocaleString('fa-IR'),
                    })}
                  </span>
                </div>
                <AvatarGroup group={avatarGroup} size="size-6" />
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export { CompanyProfile, type ICompanyProfileItem, type ICompanyProfileItems };
