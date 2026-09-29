'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type {
  BillingPaymentMethod,
  BillingSummary,
  BillingPaymentTransaction,
  SubscriptionPlan,
  Workspace,
} from '@/types';
import {
  getUsagePercent,
  resolvePrimaryPaymentMethod,
  resolveCurrentPlan,
  toBillingCycleLabel,
  toInvoiceRows,
  toInvoiceRowsFromTransactions,
} from './billing-utils';

type BillingWorkspaceDetail = Workspace;

export function useBillingData() {
  const { t } = useTranslation();
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [workspaceDetail, setWorkspaceDetail] =
    useState<BillingWorkspaceDetail | null>(null);
  const [paymentTransactions, setPaymentTransactions] = useState<BillingPaymentTransaction[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<BillingPaymentMethod[]>([]);
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  useEffect(() => {
    let mounted = true;

    // اگر workspace نداریم، فقط پلن‌ها را fetch می‌کنیم (برای onboarding)
    if (!activeWorkspaceId) {
      setWorkspaceDetail(null);
      
      const loadPlansOnly = async () => {
        setIsLoading(true);
        try {
          const plansResponse = await api.get<SubscriptionPlan[]>('/api/v1/subscriptions/plans');
          if (mounted) {
            setPlans(plansResponse.data.filter((plan) => plan.is_active));
          }
        } catch (err) {
          console.error('Failed to load plans:', err);
        } finally {
          if (mounted) setIsLoading(false);
        }
      };
      loadPlansOnly();
      return () => { mounted = false; };
    }

    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [
          plansResponse,
          workspaceResponse,
          paymentsResponse,
          methodsResponse,
          summaryResponse,
        ] = await Promise.all([
          api.get<SubscriptionPlan[]>('/api/v1/subscriptions/plans'),
          api.get<BillingWorkspaceDetail>(`/api/v1/workspaces/${activeWorkspaceId}`),
          api.get<BillingPaymentTransaction[]>(
            `/api/v1/workspaces/${activeWorkspaceId}/billing/payments?limit=100`,
          ),
          api.get<{ default_gateway: string; methods: BillingPaymentMethod[] }>(
            `/api/v1/workspaces/${activeWorkspaceId}/billing/payment-methods`,
          ),
          api.get<BillingSummary>(`/api/v1/workspaces/${activeWorkspaceId}/billing/summary`),
        ]);

        if (!mounted) return;

        const activePlans = plansResponse.data.filter((plan) => plan.is_active);
        setPlans(activePlans);
        setWorkspaceDetail(workspaceResponse.data);
        setPaymentTransactions(paymentsResponse.data ?? []);
        setPaymentMethods(methodsResponse.data?.methods ?? []);
        setSummary(summaryResponse.data ?? null);
      } catch (err: any) {
        if (!mounted) return;
        const detail =
          err?.response?.data?.detail || t('workspace.billing.shared.fetchError');
        setError(detail);
        setSummary(null);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, [activeWorkspaceId]);

  const activeWorkspace = useMemo(() => {
    if (!activeWorkspaceId) return null;
    return (
      workspaceDetail ??
      workspaces.find((workspace) => workspace.id === activeWorkspaceId) ??
      null
    );
  }, [activeWorkspaceId, workspaceDetail, workspaces]);

  const currentPlan = useMemo(
    () => resolveCurrentPlan(plans, activeWorkspace),
    [plans, activeWorkspace],
  );

  const usage = useMemo(() => {
    const members = activeWorkspace?.members_count ?? 0;
    const channels = activeWorkspace?.channels_count ?? 0;
    const posts = activeWorkspace?.posts_count ?? 0;

    return {
      members,
      channels,
      posts,
      maxMembers: currentPlan?.max_users ?? 0,
      maxChannels: currentPlan?.max_channels ?? 0,
      maxPosts: currentPlan?.max_scheduled_posts ?? 0,
      membersPercent: getUsagePercent(members, currentPlan?.max_users ?? 0),
      channelsPercent: getUsagePercent(channels, currentPlan?.max_channels ?? 0),
      postsPercent: getUsagePercent(posts, currentPlan?.max_scheduled_posts ?? 0),
    };
  }, [activeWorkspace, currentPlan]);

  const invoiceRows = useMemo(() => {
    if (paymentTransactions.length > 0) {
      return toInvoiceRowsFromTransactions(paymentTransactions, t);
    }
    return toInvoiceRows(activeWorkspace, currentPlan, t);
  }, [activeWorkspace, currentPlan, paymentTransactions, t]);

  const paymentSummary = useMemo(() => {
    const subscriptionStatus = activeWorkspace?.subscription_status ?? null;
    const paymentMethod = activeWorkspace?.subscription_payment_method ?? 'zibal';
    const primaryMethod = resolvePrimaryPaymentMethod(paymentMethods);
    return {
      gateway:
        primaryMethod?.title ??
        (paymentMethod.toLowerCase() === 'zibal' ? t('workspace.billing.shared.gateway.zibal') : paymentMethod),
      cycleLabel: toBillingCycleLabel(activeWorkspace?.subscription_billing_cycle, t),
      status: subscriptionStatus,
      startedAt: activeWorkspace?.subscription_started_at ?? activeWorkspace?.updated_at ?? null,
      nextBillingDate: activeWorkspace?.subscription_next_billing_date ?? null,
    };
  }, [activeWorkspace, paymentMethods, t]);

  return {
    workspaces,
    activeWorkspaceId,
    activeWorkspace,
    plans,
    currentPlan,
    usage,
    invoiceRows,
    paymentTransactions,
    paymentMethods,
    summary,
    paymentSummary,
    isLoading,
    error,
  };
}
