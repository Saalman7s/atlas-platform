'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useAccessStore } from '@/store/accessStore';
import type { Permission, Role } from '@/types';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '@/lib/axios';

function buildRoleSchema(t: TFunction) {
  return z.object({
    name: z.string().min(2, t('admin.roles.validation.nameMin')).max(100),
    slug: z.string().min(2, t('admin.roles.validation.slugMin')).max(100),
    description: z.string().max(255).optional(),
  });
}

export type RoleFormValues = z.infer<ReturnType<typeof buildRoleSchema>>;

function buildPermissionSchema(t: TFunction) {
  return z.object({
    name: z.string().min(2, t('admin.roles.validation.permissionNameMin')).max(100),
    slug: z.string().min(2, t('admin.roles.validation.slugMin')).max(100),
    description: z.string().max(255).optional(),
  });
}

export type PermissionFormValues = z.infer<ReturnType<typeof buildPermissionSchema>>;

export function useRoles() {
  const { t } = useTranslation();
  const permissions = useAccessStore((state) => state.permissions);
  const fetchAccess = useAccessStore((state) => state.fetchAccess);
  const canRead = permissions.includes('roles.read');
  const canCreate = permissions.includes('roles.create');
  const canUpdate = permissions.includes('roles.update');
  const canArchive = permissions.includes('roles.archive');

  const [roles, setRoles] = useState<Role[]>([]);
  const [systemPermissions, setSystemPermissions] = useState<Permission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const roleForm = useForm<RoleFormValues>({
    resolver: zodResolver(buildRoleSchema(t)),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
    },
  });

  const permissionForm = useForm<PermissionFormValues>({
    resolver: zodResolver(buildPermissionSchema(t)),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
    },
  });

  useEffect(() => {
    fetchAccess();
  }, [fetchAccess]);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [rolesResponse, permissionsResponse] = await Promise.all([
        api.get<Role[]>('/api/v1/roles/', { params: { active_only: false } }),
        api.get<Permission[]>('/api/v1/roles/permissions', {
          params: { active_only: true },
        }),
      ]);
      setRoles(rolesResponse.data);
      setSystemPermissions(permissionsResponse.data);
    } catch (err: any) {
      const message = err?.response?.data?.detail || t('admin.roles.fetchError');
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (canRead) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canRead]);

  const handleCreateRole = async (values: RoleFormValues) => {
    setIsSubmitting(true);
    try {
      await api.post('/api/v1/roles/', {
        ...values,
        permission_ids: selectedPermissions,
      });
      toast.success(t('admin.roles.roleCreated'));
      roleForm.reset();
      setSelectedPermissions([]);
      fetchData();
    } catch (err: any) {
      const message = err?.response?.data?.detail || t('admin.roles.roleCreateError');
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreatePermission = async (values: PermissionFormValues) => {
    setIsSubmitting(true);
    try {
      await api.post('/api/v1/roles/permissions', values);
      toast.success(t('admin.roles.permissionCreated'));
      permissionForm.reset();
      fetchData();
    } catch (err: any) {
      const message = err?.response?.data?.detail || t('admin.roles.permissionCreateError');
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleArchiveRole = async (roleId: string) => {
    try {
      await api.post(`/api/v1/roles/${roleId}/archive`);
      toast.success(t('admin.roles.roleArchived'));
      fetchData();
    } catch (err: any) {
      const message = err?.response?.data?.detail || t('admin.roles.roleArchiveError');
      toast.error(message);
    }
  };

  const handleEditRole = (role: Role) => {
    setEditingRole(role);
    roleForm.reset({
      name: role.name,
      slug: role.slug,
      description: role.description || '',
    });
    setSelectedPermissions(role.permissions?.map((perm) => perm.id) || []);
  };

  const handleUpdateRole = async () => {
    if (!editingRole) return;
    setIsSubmitting(true);
    try {
      await api.put(`/api/v1/roles/${editingRole.id}`, {
        name: roleForm.getValues('name'),
        description: roleForm.getValues('description'),
        is_active: editingRole.is_active,
        permission_ids: selectedPermissions,
      });
      toast.success(t('admin.roles.roleUpdated'));
      setEditingRole(null);
      roleForm.reset();
      setSelectedPermissions([]);
      fetchData();
    } catch (err: any) {
      const message = err?.response?.data?.detail || t('admin.roles.roleUpdateError');
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    canRead,
    canCreate,
    canUpdate,
    canArchive,
    roles,
    systemPermissions,
    isLoading,
    error,
    selectedPermissions,
    setSelectedPermissions,
    editingRole,
    setEditingRole,
    isSubmitting,
    roleForm,
    permissionForm,
    handleCreateRole,
    handleCreatePermission,
    handleArchiveRole,
    handleEditRole,
    handleUpdateRole,
  };
}
