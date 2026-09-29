'use client';

import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { useAccessStore } from '@/store/accessStore';
import { toast } from 'sonner';
import type { Role } from '@/types';
import { getApiErrorMessage } from '../../admin-users-shared';
import type { AdminUserDetail, UserLog, UserPayment } from './types';

export function useUserDetail(userId: string) {
  const { t } = useTranslation();
  const permissions = useAccessStore((state) => state.permissions);
  const fetchAccess = useAccessStore((state) => state.fetchAccess);

  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [logs, setLogs] = useState<UserLog[]>([]);
  const [payments, setPayments] = useState<UserPayment[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isStatusLoading, setIsStatusLoading] = useState(false);
  const [isResetLoading, setIsResetLoading] = useState(false);
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [isRoleSubmitting, setIsRoleSubmitting] = useState(false);

  const canRead = permissions.includes('users.read');
  const canUpdate = permissions.includes('users.update');
  const canReadPlans = permissions.includes('plans.read');

  useEffect(() => {
    fetchAccess();
  }, [fetchAccess]);

  const fetchData = useCallback(async () => {
    if (!canRead) return;
    setIsLoading(true);
    setError(null);
    try {
      const requests: Promise<unknown>[] = [
        api.get<AdminUserDetail>(`/api/v1/admin/users/${userId}`),
        api.get<UserLog[]>(`/api/v1/admin/users/${userId}/logs`, {
          params: { limit: 20 },
        }),
        api.get<Role[]>('/api/v1/roles/', { params: { active_only: true } }),
      ];
      if (canReadPlans) {
        requests.push(
          api.get<UserPayment[]>(`/api/v1/admin/users/${userId}/payments`, {
            params: { limit: 20 },
          })
        );
      }
      const results = await Promise.all(requests);
      setUser((results[0] as { data: AdminUserDetail }).data);
      setLogs((results[1] as { data: UserLog[] }).data);
      setRoles((results[2] as { data: Role[] }).data);
      if (canReadPlans && results[3]) {
        setPayments((results[3] as { data: UserPayment[] }).data);
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('admin.userDetail.fetchError')));
    } finally {
      setIsLoading(false);
    }
  }, [canRead, canReadPlans, userId, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleToggleStatus = async () => {
    if (!user) return;
    setIsStatusLoading(true);
    try {
      await api.put(`/api/v1/admin/users/${userId}/status`, {
        is_active: !user.is_active,
      });
      toast.success(
        !user.is_active
          ? t('admin.userDetail.userActivated')
          : t('admin.userDetail.userDeactivated'),
      );
      await fetchData();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('admin.userDetail.statusChangeError')));
    } finally {
      setIsStatusLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setIsResetLoading(true);
    try {
      await api.post(`/api/v1/admin/users/${userId}/reset-password`);
      toast.success(t('admin.userDetail.resetCodeSent'));
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('admin.userDetail.resetCodeError')));
    } finally {
      setIsResetLoading(false);
    }
  };

  const handleOpenRoleDialog = () => {
    if (!user) return;
    setSelectedRoleIds(user.roles.map((r) => r.id));
    setIsRoleDialogOpen(true);
  };

  const handleToggleRole = (roleId: string, checked: boolean) => {
    setSelectedRoleIds((prev) =>
      checked ? [...prev, roleId] : prev.filter((id) => id !== roleId),
    );
  };

  const handleSaveRoles = async () => {
    setIsRoleSubmitting(true);
    try {
      await api.post(`/api/v1/users/${userId}/roles`, {
        role_ids: selectedRoleIds,
      });
      toast.success(t('admin.users.rolesUpdated'));
      setIsRoleDialogOpen(false);
      await fetchData();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('admin.users.rolesSaveError')));
    } finally {
      setIsRoleSubmitting(false);
    }
  };

  return {
    user,
    logs,
    payments,
    roles,
    isLoading,
    error,
    isStatusLoading,
    isResetLoading,
    isRoleDialogOpen,
    setIsRoleDialogOpen,
    selectedRoleIds,
    isRoleSubmitting,
    canRead,
    canUpdate,
    canReadPlans,
    handleToggleStatus,
    handleResetPassword,
    handleOpenRoleDialog,
    handleToggleRole,
    handleSaveRoles,
  };
}
