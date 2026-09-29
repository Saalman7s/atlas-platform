'use client';

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { EllipsisVertical, Edit, Calendar } from 'lucide-react';
import { formatDateFa } from '@/app/(protected)/workspace/billing/shared/billing-utils';
import { api } from '@/lib/axios';
import { toast } from 'sonner';

interface SubscriptionInfoProps {
  subscription: {
    id: string;
    plan: {
      id: string;
      name: string;
      slug: string;
    };
    status: string;
    started_at: string;
    expires_at: string | null;
    next_billing_date: string | null;
  } | null;
  workspaceId: string;
  workspaceType: string;
}

interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  workspace_type: string;
  tier: string;
  price_monthly: number;
  price_yearly: number;
}

function getStatusLabels(t: TFunction): Record<string, string> {
  return {
    active: t('admin.dashboard.active'),
    expired: t('admin.workspaceDetail.subscriptionInfo.expired'),
    cancelled: t('admin.subscriptions.status.cancelled'),
    trial: t('admin.subscriptions.status.trial'),
  };
}

function getWorkspaceTypeLabels(t: TFunction): Record<string, string> {
  return {
    personal: t('admin.plans.workspaceTypes.personal'),
    team: t('admin.plans.workspaceTypes.team'),
    organization: t('admin.plans.workspaceTypes.organization'),
  };
}

function getTierLabels(t: TFunction): Record<string, string> {
  return {
    free: t('admin.plans.tiers.free'),
    basic: t('admin.plans.tiers.basic'),
    growth: t('admin.plans.tiers.growth'),
    pro: t('admin.plans.tiers.pro'),
  };
}

export function SubscriptionInfo({ subscription, workspaceId, workspaceType }: SubscriptionInfoProps) {
  const { t } = useTranslation();
  const statusLabels = getStatusLabels(t);
  const workspaceTypeLabels = getWorkspaceTypeLabels(t);
  const tierLabels = getTierLabels(t);
  const [isChangePlanOpen, setIsChangePlanOpen] = useState(false);
  const [isExtendOpen, setIsExtendOpen] = useState(false);
  const [selectedWorkspaceType, setSelectedWorkspaceType] = useState('');
  const [selectedTier, setSelectedTier] = useState('');
  const [extendDays, setExtendDays] = useState('30');
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Extract current tier from plan slug
  const getCurrentTier = () => {
    if (!subscription?.plan.slug) return '';
    // Plan slug format: "personal-free", "team-basic", etc.
    const parts = subscription.plan.slug.split('-');
    return parts[parts.length - 1]; // Get the last part (tier)
  };

  useEffect(() => {
    if (isChangePlanOpen) {
      fetchPlans();
      // Set default values when dialog opens
      setSelectedWorkspaceType(workspaceType);
      setSelectedTier(getCurrentTier());
    }
  }, [isChangePlanOpen, workspaceType]);

  const fetchPlans = async () => {
    try {
      const response = await api.get<SubscriptionPlan[]>('/api/v1/admin/subscription-plans');
      setPlans(response.data);
    } catch (error) {
      console.error('Error fetching plans:', error);
      toast.error(t('admin.workspaceDetail.subscriptionInfo.fetchPlansError'));
    }
  };

  if (!subscription) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t('admin.workspaceDetail.subscriptionInfo.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{t('admin.workspaceDetail.subscriptionInfo.noSubscription')}</p>
        </CardContent>
      </Card>
    );
  }

  const handleChangePlan = async () => {
    if (!selectedWorkspaceType || !selectedTier) {
      toast.error(t('admin.workspaceDetail.subscriptionInfo.selectTypeAndTier'));
      return;
    }

    setIsLoading(true);
    try {
      await api.put(`/api/v1/admin/workspaces/${workspaceId}/subscription/change-plan`, {
        workspace_type: selectedWorkspaceType,
        tier: selectedTier,
      });
      toast.success(t('admin.workspaceDetail.subscriptionInfo.planChangeSuccess'));
      setIsChangePlanOpen(false);
      // Reload page to show updated data
      window.location.reload();
    } catch (error: any) {
      console.error('Error changing plan:', error);
      toast.error(error.response?.data?.detail || t('admin.workspaceDetail.subscriptionInfo.planChangeError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleExtend = async () => {
    const days = parseInt(extendDays);
    if (!days || days < 1) {
      toast.error(t('admin.workspaceDetail.subscriptionInfo.daysMustBePositive'));
      return;
    }

    setIsLoading(true);
    try {
      await api.put(`/api/v1/admin/workspaces/${workspaceId}/subscription/extend`, {
        days,
      });
      toast.success(t('admin.workspaceDetail.subscriptionInfo.extendSuccess'));
      setIsExtendOpen(false);
      // Reload page to show updated data
      window.location.reload();
    } catch (error: any) {
      console.error('Error extending subscription:', error);
      toast.error(error.response?.data?.detail || t('admin.workspaceDetail.subscriptionInfo.extendError'));
    } finally {
      setIsLoading(false);
    }
  };

  // Group plans by workspace type
  const availableTiers = selectedWorkspaceType
    ? plans
        .filter((p) => p.workspace_type === selectedWorkspaceType)
        .map((p) => p.tier)
        .filter((tier, index, self) => self.indexOf(tier) === index)
    : [];

  const currentTier = getCurrentTier();

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t('admin.workspaceDetail.subscriptionInfo.title')}</CardTitle>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon">
                <EllipsisVertical />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[175px]" side="bottom" align="end">
              <DropdownMenuItem onClick={() => setIsChangePlanOpen(true)}>
                <Edit className="size-4" />
                <span>{t('admin.workspaceDetail.subscriptionInfo.changePlan')}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setIsExtendOpen(true)}>
                <Calendar className="size-4" />
                <span>{t('admin.workspaceDetail.subscriptionInfo.extendSubscription')}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <span className="text-sm text-muted-foreground">{t('admin.workspaceDetail.subscriptionInfo.plan')}:</span>
            <p className="mt-1 text-sm font-medium">{subscription.plan.name}</p>
          </div>
          <div>
            <span className="text-sm text-muted-foreground">{t('admin.dashboard.table.status')}:</span>
            <div className="mt-1">
              <Badge variant={subscription.status === 'active' ? 'success' : 'secondary'}>
                {statusLabels[subscription.status] || subscription.status}
              </Badge>
            </div>
          </div>
          <div>
            <span className="text-sm text-muted-foreground">{t('admin.workspaceDetail.subscriptionInfo.startDate')}:</span>
            <p className="mt-1 text-sm">{formatDateFa(subscription.started_at)}</p>
          </div>
          <div>
            <span className="text-sm text-muted-foreground">{t('admin.workspaceDetail.subscriptionInfo.endDate')}:</span>
            <p className="mt-1 text-sm">
              {subscription.next_billing_date
                ? formatDateFa(subscription.next_billing_date)
                : subscription.expires_at
                  ? formatDateFa(subscription.expires_at)
                  : t('admin.workspaceDetail.subscriptionInfo.unlimited')}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Change Plan Dialog */}
      <Dialog open={isChangePlanOpen} onOpenChange={setIsChangePlanOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.workspaceDetail.subscriptionInfo.changePlanTitle')}</DialogTitle>
            <DialogDescription>
              {t('admin.workspaceDetail.subscriptionInfo.changePlanDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="workspace-type">{t('admin.plans.fields.workspaceType')}</Label>
              <Select value={selectedWorkspaceType} onValueChange={(value) => {
                setSelectedWorkspaceType(value);
                // Keep the same tier if available in new workspace type
                const newAvailableTiers = plans
                  .filter((p) => p.workspace_type === value)
                  .map((p) => p.tier);
                if (!newAvailableTiers.includes(selectedTier)) {
                  setSelectedTier('');
                }
              }}>
                <SelectTrigger id="workspace-type">
                  <SelectValue placeholder={t('admin.workspaceDetail.subscriptionInfo.selectWorkspaceType')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="personal">{t('admin.plans.workspaceTypes.personal')}</SelectItem>
                  <SelectItem value="team">{t('admin.plans.workspaceTypes.team')}</SelectItem>
                  <SelectItem value="organization">{t('admin.plans.workspaceTypes.organization')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tier">{t('admin.plans.fields.tier')}</Label>
              <Select
                value={selectedTier}
                onValueChange={setSelectedTier}
                disabled={!selectedWorkspaceType}
              >
                <SelectTrigger id="tier">
                  <SelectValue placeholder={t('admin.workspaceDetail.subscriptionInfo.selectTier')} />
                </SelectTrigger>
                <SelectContent>
                  {availableTiers.map((tier) => (
                    <SelectItem key={tier} value={tier}>
                      {tierLabels[tier] || tier}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-lg bg-muted p-3 space-y-1">
              <p className="text-sm text-muted-foreground">
                {t('admin.workspaceDetail.subscriptionInfo.currentPlan')}: <span className="font-medium text-foreground">{subscription.plan.name}</span>
              </p>
              <p className="text-sm text-muted-foreground">
                {t('admin.workspaces.table.type')}: <span className="font-medium text-foreground">{workspaceTypeLabels[workspaceType]}</span>
                {' • '}
                {t('admin.plans.fields.tier')}: <span className="font-medium text-foreground">{tierLabels[currentTier] || currentTier}</span>
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsChangePlanOpen(false)} disabled={isLoading}>
              {t('admin.plans.cancel')}
            </Button>
            <Button onClick={handleChangePlan} disabled={!selectedWorkspaceType || !selectedTier || isLoading}>
              {isLoading ? t('admin.workspaceDetail.subscriptionInfo.changing') : t('admin.workspaceDetail.subscriptionInfo.changePlan')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Extend Subscription Dialog */}
      <Dialog open={isExtendOpen} onOpenChange={setIsExtendOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.workspaceDetail.subscriptionInfo.extendSubscription')}</DialogTitle>
            <DialogDescription>
              {t('admin.workspaceDetail.subscriptionInfo.extendDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="days">{t('admin.workspaceDetail.subscriptionInfo.daysCount')}</Label>
              <Input
                id="days"
                type="number"
                min="1"
                value={extendDays}
                onChange={(e) => setExtendDays(e.target.value)}
                placeholder="30"
              />
            </div>
            <div className="rounded-lg bg-muted p-3 space-y-1">
              <p className="text-sm text-muted-foreground">
                {t('admin.workspaceDetail.subscriptionInfo.currentEndDate')}: <span className="font-medium text-foreground">
                  {subscription.next_billing_date
                    ? formatDateFa(subscription.next_billing_date)
                    : subscription.expires_at
                      ? formatDateFa(subscription.expires_at)
                      : t('admin.workspaceDetail.subscriptionInfo.unlimited')}
                </span>
              </p>
              {(subscription.next_billing_date || subscription.expires_at) && extendDays && (
                <p className="text-sm text-muted-foreground">
                  {t('admin.workspaceDetail.subscriptionInfo.newEndDate')}: <span className="font-medium text-foreground">
                    {formatDateFa(
                      new Date(
                        new Date(subscription.next_billing_date || subscription.expires_at!).getTime() +
                        parseInt(extendDays) * 24 * 60 * 60 * 1000
                      ).toISOString()
                    )}
                  </span>
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsExtendOpen(false)} disabled={isLoading}>
              {t('admin.plans.cancel')}
            </Button>
            <Button onClick={handleExtend} disabled={!extendDays || parseInt(extendDays) < 1 || isLoading}>
              {isLoading ? t('admin.workspaceDetail.subscriptionInfo.extending') : t('admin.workspaceDetail.subscriptionInfo.extendSubscription')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
