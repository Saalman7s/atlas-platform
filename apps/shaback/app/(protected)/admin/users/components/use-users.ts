'use client';

import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import type { Role, UserRoleResponse } from '@/types';
import { useAccessStore } from '@/store/accessStore';
import { SortingState, PaginationState } from '@tanstack/react-table';
import { toast } from 'sonner';
import { getApiErrorMessage } from '../admin-users-shared';

export function useUsers() {
  const { t } = useTranslation();
  const permissions = useAccessStore((state) => state.permissions);
  const fetchAccess = useAccessStore((state) => state.fetchAccess);
  const [users, setUsers] = useState<UserRoleResponse[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserRoleResponse | null>(null);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [userToReset, setUserToReset] = useState<UserRoleResponse | null>(null);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'created_at', desc: true },
  ]);

  const canReadUsers = permissions.includes('users.read');
  const canUpdateUsers = permissions.includes('users.update');

  useEffect(() => {
    fetchAccess();
  }, [fetchAccess]);

  const fetchData = useCallback(async () => {
    if (!canReadUsers) return;
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | boolean> = {
        limit: '100',
        offset: '0',
      };
      if (activeFilter === 'active') params.active_only = true;
      else if (activeFilter === 'inactive') params.active_only = false;
      else params.active_only = false;
      if (search.trim()) params.search = search.trim();

      const [usersResponse, rolesResponse] = await Promise.all([
        api.get<UserRoleResponse[]>('/api/v1/users/', { params }),
        api.get<Role[]>('/api/v1/roles/', { params: { active_only: true } }),
      ]);

      let data = usersResponse.data;
      if (activeFilter === 'active') data = data.filter((u) => u.is_active);
      else if (activeFilter === 'inactive') data = data.filter((u) => !u.is_active);

      setUsers(data);
      setRoles(rolesResponse.data);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('admin.users.fetchError')));
    } finally {
      setIsLoading(false);
    }
  }, [canReadUsers, search, activeFilter, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenRoles = (user: UserRoleResponse) => {
    setSelectedUser(user);
    setSelectedRoleIds(user.roles.map((role) => role.id));
  };

  const handleToggleRole = (roleId: string, checked: boolean) => {
    setSelectedRoleIds((prev) =>
      checked ? [...prev, roleId] : prev.filter((id) => id !== roleId),
    );
  };

  const handleSaveRoles = async () => {
    if (!selectedUser) return;
    setIsSubmitting(true);
    try {
      await api.post<UserRoleResponse>(`/api/v1/users/${selectedUser.id}/roles`, {
        role_ids: selectedRoleIds,
      });
      toast.success(t('admin.users.rolesUpdated'));
      setSelectedUser(null);
      setSelectedRoleIds([]);
      await fetchData();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('admin.users.rolesSaveError')));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetOnboarding = async () => {
    if (!userToReset) return;
    setIsSubmitting(true);
    try {
      await api.post(`/api/v1/admin/users/${userToReset.id}/reset-onboarding`);
      toast.success(t('admin.users.resetSuccess'));
      setResetDialogOpen(false);
      setUserToReset(null);
      fetchData();
    } catch (error: any) {
      const msg =
        error.response?.data?.detail ||
        error.response?.data?.message ||
        t('admin.users.resetError');
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenResetDialog = (user: UserRoleResponse) => {
    setUserToReset(user);
    setResetDialogOpen(true);
  };

  return {
    users,
    roles,
    isLoading,
    error,
    selectedUser,
    setSelectedUser,
    selectedRoleIds,
    isSubmitting,
    resetDialogOpen,
    setResetDialogOpen,
    userToReset,
    search,
    setSearch,
    activeFilter,
    setActiveFilter,
    pagination,
    setPagination,
    sorting,
    setSorting,
    canReadUsers,
    canUpdateUsers,
    fetchData,
    handleOpenRoles,
    handleToggleRole,
    handleSaveRoles,
    handleResetOnboarding,
    handleOpenResetDialog,
  };
}
