export interface AdminUserDetail {
  id: string;
  phone: string;
  full_name: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  avatar_url: string | null;
  is_active: boolean;
  is_verified: boolean;
  is_admin: boolean;
  created_at: string;
  last_login_at: string | null;
  roles: { id: string; name: string; slug: string; is_system: boolean }[];
  workspaces: {
    workspace_id: string;
    workspace_name: string;
    role: string;
    plan_name: string | null;
    subscription_status: string | null;
  }[];
}

export interface UserLog {
  id: string;
  auth_method: string;
  ip_address: string | null;
  user_agent: string | null;
  success: boolean;
  failure_reason: string | null;
  created_at: string;
}

export interface UserPayment {
  id: string;
  workspace_id: string;
  gateway: string;
  status: string;
  amount: number;
  currency: string;
  invoice_number: string;
  created_at: string;
  paid_at: string | null;
}

import type { TFunction } from 'i18next';

export function getAuthMethodLabels(t: TFunction): Record<string, string> {
  return {
    sms_otp: t('admin.userDetail.authMethods.smsOtp'),
    bale_otp: t('admin.userDetail.authMethods.baleOtp'),
    password: t('admin.userDetail.authMethods.password'),
    gap_oauth: t('admin.userDetail.authMethods.gapOauth'),
    sms_ir_delivery: t('admin.userDetail.authMethods.smsDelivery'),
    bale_delivery: t('admin.userDetail.authMethods.baleDelivery'),
  };
}

export function getWorkspaceRoleLabels(t: TFunction): Record<string, string> {
  return {
    owner: t('admin.userDetail.workspaceRoles.owner'),
    admin: t('admin.userDetail.workspaceRoles.admin'),
    member: t('admin.userDetail.workspaceRoles.member'),
  };
}

export function getPaymentStatusLabels(t: TFunction): Record<string, string> {
  return {
    success: t('admin.userDetail.paymentStatus.success'),
    failed: t('admin.userDetail.paymentStatus.failed'),
    pending: t('admin.userDetail.paymentStatus.pending'),
    initiated: t('admin.userDetail.paymentStatus.initiated'),
    cancelled: t('admin.userDetail.paymentStatus.cancelled'),
    expired: t('admin.userDetail.paymentStatus.expired'),
  };
}

export function formatPriceToman(amount: number, t: TFunction): string {
  return new Intl.NumberFormat('fa-IR').format(amount) + ' ' + t('admin.dashboard.toman');
}
