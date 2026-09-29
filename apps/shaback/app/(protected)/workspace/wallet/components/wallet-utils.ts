import DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import type { TFunction } from 'i18next';
import type { BadgeProps } from '@/components/ui/badge';
import type {
  WalletTransactionSource,
  WalletTransactionStatus,
  WalletTransactionType,
} from '@/types';

export const QUICK_TOPUP_AMOUNTS = [50000, 100000, 200000, 500000];

export const formatToman = (value: number | string | null | undefined, t: TFunction) => {
  if (value === null || value === undefined) return t('workspace.wallet.utils.zeroToman');
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return t('workspace.wallet.utils.zeroToman');
  return t('workspace.wallet.utils.tomanAmount', { value: numeric.toLocaleString('fa-IR') });
};

export const formatWalletDateFa = (value?: string | null) => {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '-';
  const jalali = new DateObject({ date: parsed, calendar: persian, locale: persian_fa });
  return jalali.format('YYYY/MM/DD HH:mm');
};

export const toWalletTxTypeLabel = (type: WalletTransactionType, t: TFunction) =>
  type === 'credit'
    ? t('workspace.wallet.utils.type.credit')
    : t('workspace.wallet.utils.type.debit');

export const toWalletTxSourceLabel = (source: WalletTransactionSource, t: TFunction) => {
  switch (source) {
    case 'zibal_topup':
      return t('workspace.wallet.utils.source.zibalTopup');
    case 'message_usage':
      return t('workspace.wallet.utils.source.messageUsage');
    case 'subscription':
      return t('workspace.wallet.utils.source.subscription');
    case 'refund':
      return t('workspace.wallet.utils.source.refund');
    case 'bonus':
      return t('workspace.wallet.utils.source.bonus');
    case 'referral':
      return t('workspace.wallet.utils.source.referral');
    case 'ai_usage':
      return t('workspace.wallet.utils.source.aiUsage');
    default:
      return source;
  }
};

export const toWalletTxStatus = (
  status: WalletTransactionStatus,
  t: TFunction,
): { label: string; variant: NonNullable<BadgeProps['variant']> } => {
  switch (status) {
    case 'completed':
      return { label: t('workspace.wallet.utils.status.completed'), variant: 'success' };
    case 'pending':
      return { label: t('workspace.wallet.utils.status.pending'), variant: 'warning' };
    case 'failed':
      return { label: t('workspace.wallet.utils.status.failed'), variant: 'destructive' };
    default:
      return { label: t('workspace.wallet.utils.status.unknown'), variant: 'secondary' };
  }
};
