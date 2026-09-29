import type { TFunction } from 'i18next';
import type {
  BillingPaymentMethod,
  BillingPaymentTransaction,
  SubscriptionPlan,
  Workspace,
  WorkspaceType,
} from '@/types';
import type { BadgeProps } from '@/components/ui/badge';

export const BILLING_TIER_ORDER = ['free', 'basic', 'growth', 'pro'] as const;

export type BillingPlanTier = (typeof BILLING_TIER_ORDER)[number];

export const formatPriceToman = (value: number | string | null | undefined, t: TFunction) => {
  if (value === null || value === undefined) return t('workspace.billing.shared.tomanZero');
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return t('workspace.billing.shared.tomanZero');
  return t('workspace.billing.shared.tomanAmount', { value: numeric.toLocaleString('fa-IR') });
};

export const formatDateFa = (value?: string | null) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('fa-IR');
};

export const addDays = (value?: string | null, days = 0) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setDate(date.getDate() + days);
  return date.toISOString();
};

export const toTierLabel = (tier: string | null | undefined, t: TFunction) => {
  if (tier === 'free') return t('workspace.billing.shared.tierLabels.free');
  if (tier === 'basic') return t('workspace.billing.shared.tierLabels.basic');
  if (tier === 'growth') return t('workspace.billing.shared.tierLabels.growth');
  if (tier === 'pro') return t('workspace.billing.shared.tierLabels.pro');
  return t('workspace.billing.shared.tierLabels.unknown');
};

export const toPlanDescription = (plan: SubscriptionPlan | null | undefined, t: TFunction) => {
  if (!plan) return t('workspace.billing.shared.planDescriptions.default');
  if (plan.workspace_type === 'personal' && plan.tier === 'free') {
    return t('workspace.billing.shared.planDescriptions.personalFree');
  }
  if (plan.workspace_type === 'personal' && plan.tier === 'basic') {
    return t('workspace.billing.shared.planDescriptions.personalBasic');
  }
  if (plan.workspace_type === 'personal' && plan.tier === 'growth') {
    return t('workspace.billing.shared.planDescriptions.personalGrowth');
  }
  if (plan.workspace_type === 'personal' && plan.tier === 'pro') {
    return t('workspace.billing.shared.planDescriptions.personalPro');
  }
  if (plan.workspace_type === 'team' && plan.tier === 'basic') {
    return t('workspace.billing.shared.planDescriptions.teamBasic');
  }
  if (plan.workspace_type === 'team' && plan.tier === 'growth') {
    return t('workspace.billing.shared.planDescriptions.teamGrowth');
  }
  if (plan.workspace_type === 'team' && plan.tier === 'pro') {
    return t('workspace.billing.shared.planDescriptions.teamPro');
  }
  if (plan.workspace_type === 'organization' && plan.tier === 'basic') {
    return t('workspace.billing.shared.planDescriptions.orgBasic');
  }
  if (plan.workspace_type === 'organization' && plan.tier === 'growth') {
    return t('workspace.billing.shared.planDescriptions.orgGrowth');
  }
  if (plan.workspace_type === 'organization' && plan.tier === 'pro') {
    return t('workspace.billing.shared.planDescriptions.orgPro');
  }
  return t('workspace.billing.shared.planDescriptions.default');
};

export const toWorkspaceTypeLabel = (type: WorkspaceType | null | undefined, t: TFunction) => {
  switch (type) {
    case 'personal':
      return t('workspace.shared.types.personal');
    case 'team':
      return t('workspace.shared.types.team');
    case 'organization':
      return t('workspace.shared.types.organization');
    default:
      return t('workspace.billing.shared.tierLabels.unknown');
  }
};

export const toBillingPageByWorkspaceType = (type?: WorkspaceType | null) => {
  return type === 'organization' || type === 'team'
    ? '/workspace/billing/enterprise'
    : '/workspace/billing/basic';
};

export const toDefaultPlanSlugByWorkspaceType = (
  type?: WorkspaceType | null,
): BillingPlanTier => {
  switch (type) {
    case 'personal':
      return 'free';
    case 'team':
    case 'organization':
      return 'basic';
    default:
      return 'free';
  }
};

export const resolveCurrentPlan = (
  plans: SubscriptionPlan[],
  workspace?: Workspace | null,
): SubscriptionPlan | null => {
  if (!plans.length) return null;
  const workspaceType = workspace?.type;
  const scopedPlans = workspaceType
    ? plans.filter((plan) => plan.workspace_type === workspaceType)
    : plans;
  const direct = scopedPlans.find(
    (plan) => plan.id === workspace?.subscription_plan_id,
  );
  if (direct) return direct;
  if (
    !workspace?.subscription_plan_id &&
    workspaceType &&
    workspaceType !== 'personal'
  ) {
    return null;
  }
  const fallbackTier = toDefaultPlanSlugByWorkspaceType(workspace?.type);
  return scopedPlans.find((plan) => plan.tier === fallbackTier) ?? null;
};

export const getPlanMap = (plans: SubscriptionPlan[]) => {
  const map = new Map<string, SubscriptionPlan>();
  plans.forEach((plan) => map.set(`${plan.workspace_type}:${plan.tier}`, plan));
  return map;
};

export const getFeatureFlag = (
  plan?: SubscriptionPlan | null,
  key?: string,
) => {
  if (!plan?.features || !key) return false;
  const raw = (plan.features as Record<string, unknown>)[key];
  return Boolean(raw);
};

export interface BillingInvoiceRow {
  id: string;
  invoice: string;
  label: string;
  status: NonNullable<BadgeProps['variant']>;
  date: string;
  dueDate: string;
  amount: string;
}

export const toBillingStatus = (status: string | null | undefined, t: TFunction) => {
  switch (status) {
    case 'active':
      return {
        label: t('workspace.billing.shared.billingStatus.active'),
        variant: 'success' as NonNullable<BadgeProps['variant']>,
      };
    case 'cancelled':
      return {
        label: t('workspace.billing.shared.billingStatus.cancelled'),
        variant: 'destructive' as NonNullable<BadgeProps['variant']>,
      };
    case 'expired':
      return {
        label: t('workspace.billing.shared.billingStatus.expired'),
        variant: 'warning' as NonNullable<BadgeProps['variant']>,
      };
    case 'pending':
      return {
        label: t('workspace.billing.shared.billingStatus.pending'),
        variant: 'warning' as NonNullable<BadgeProps['variant']>,
      };
    case 'initiated':
      return {
        label: t('workspace.billing.shared.billingStatus.initiated'),
        variant: 'secondary' as NonNullable<BadgeProps['variant']>,
      };
    case 'trial':
      return {
        label: t('workspace.billing.shared.billingStatus.trial'),
        variant: 'secondary' as NonNullable<BadgeProps['variant']>,
      };
    default:
      return {
        label: t('workspace.billing.shared.billingStatus.unknown'),
        variant: 'secondary' as NonNullable<BadgeProps['variant']>,
      };
  }
};

export const toPaymentStatusLabel = (status: string | null | undefined, t: TFunction) => {
  switch (status) {
    case 'success':
      return t('workspace.billing.shared.paymentStatus.success');
    case 'failed':
      return t('workspace.billing.shared.paymentStatus.failed');
    case 'pending':
      return t('workspace.billing.shared.paymentStatus.pending');
    case 'cancelled':
      return t('workspace.billing.shared.paymentStatus.cancelled');
    case 'expired':
      return t('workspace.billing.shared.paymentStatus.expired');
    case 'initiated':
      return t('workspace.billing.shared.paymentStatus.initiated');
    default:
      return t('workspace.billing.shared.paymentStatus.unknown');
  }
};

export const toGatewayLabel = (gateway: string | null | undefined, t: TFunction) => {
  switch ((gateway || '').toLowerCase()) {
    case 'zibal':
      return t('workspace.billing.shared.gateway.zibal');
    case 'card_to_card':
      return t('workspace.billing.shared.gateway.cardToCard');
    case 'eitaa_wallet':
      return t('workspace.billing.shared.gateway.eitaaWallet');
    case 'bale_wallet':
      return t('workspace.billing.shared.gateway.baleWallet');
    default:
      return gateway || t('workspace.billing.shared.gateway.unknown');
  }
};

export const toBillingCycleLabel = (cycle: string | null | undefined, t: TFunction) => {
  if (cycle === 'yearly') return t('workspace.billing.shared.billingCycle.yearly');
  if (cycle === 'monthly') return t('workspace.billing.shared.billingCycle.monthly');
  return t('workspace.billing.shared.billingCycle.unknown');
};

export const getUsagePercent = (used = 0, limit = 0) => {
  if (!limit || limit <= 0) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
};

export const toInvoiceRows = (
  workspace: Workspace | null | undefined,
  plan: SubscriptionPlan | null | undefined,
  t: TFunction,
): BillingInvoiceRow[] => {
  if (!workspace || !plan) return [];

  const billingCycle = workspace.subscription_billing_cycle ?? 'monthly';
  const amount =
    billingCycle === 'yearly' ? plan.price_yearly : plan.price_monthly;
  const issueDate = workspace.subscription_started_at ?? workspace.updated_at;
  const dueDate =
    workspace.subscription_next_billing_date ??
    addDays(issueDate, billingCycle === 'yearly' ? 365 : 30);
  const status = toBillingStatus(workspace.subscription_status, t);
  const workspaceCode = workspace.id.slice(0, 6).toUpperCase();

  const entries: BillingInvoiceRow[] = [
    {
      id: `${workspace.id}-current`,
      invoice: `INV-${workspaceCode}-001`,
      label: status.label,
      status: status.variant,
      date: formatDateFa(issueDate),
      dueDate: formatDateFa(dueDate),
      amount: formatPriceToman(amount, t),
    },
  ];

  if (workspace.subscription_next_billing_date) {
    entries.unshift({
      id: `${workspace.id}-next`,
      invoice: `INV-${workspaceCode}-NEXT`,
      label: t('workspace.billing.shared.nextPeriodLabel'),
      status: 'warning',
      date: formatDateFa(workspace.subscription_next_billing_date),
      dueDate: formatDateFa(workspace.subscription_next_billing_date),
      amount: formatPriceToman(amount, t),
    });
  }

  return entries;
};

export const toInvoiceRowsFromTransactions = (
  transactions: BillingPaymentTransaction[],
  t: TFunction,
): BillingInvoiceRow[] => {
  return transactions.map((transaction) => {
    const mapped = toBillingStatus(transaction.status, t);
    return {
      id: transaction.id,
      invoice: transaction.invoice_number,
      label: toPaymentStatusLabel(transaction.status, t),
      status: mapped.variant,
      date: formatDateFa(transaction.paid_at || transaction.created_at),
      dueDate: formatDateFa(transaction.updated_at || transaction.created_at),
      amount: formatPriceToman(transaction.amount, t),
    };
  });
};

export const resolvePrimaryPaymentMethod = (
  methods: BillingPaymentMethod[],
) => {
  return methods.find((item) => item.active) ?? methods[0] ?? null;
};
