import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { toast } from 'sonner';
import { api } from '@/lib/axios';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { WorkspaceMember } from '../../workspace-member-shared';
import { useMemberColumns } from './members-columns';

export function useWorkspaceMembers() {
  const { t } = useTranslation();
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const fetchWorkspaces = useWorkspaceStore((s) => s.fetchWorkspaces);

  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(false);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviting, setInviting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) || null,
    [workspaces, activeWorkspaceId],
  );

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const loadMembers = useCallback(async () => {
    if (!activeWorkspaceId) return;
    setLoading(true);
    try {
      const { data } = await api.get<WorkspaceMember[]>(
        `/api/v1/workspaces/${activeWorkspaceId}/members`,
      );
      setMembers(data);
    } catch {
      toast.error(t('workspace.members.toasts.fetchError'));
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId, t]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const handleInvite = async () => {
    if (!activeWorkspaceId || !invitePhone.trim()) return;
    setInviting(true);
    try {
      await api.post(`/api/v1/workspaces/${activeWorkspaceId}/members`, {
        phone: invitePhone.trim(),
        role: inviteRole,
      });
      toast.success(t('workspace.members.toasts.addSuccess'));
      setInvitePhone('');
      setInviteRole('member');
      setInviteOpen(false);
      await loadMembers();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || t('workspace.members.toasts.addError'));
    } finally {
      setInviting(false);
    }
  };

  const handleChangeRole = async (memberId: string, newRole: string) => {
    if (!activeWorkspaceId) return;
    try {
      await api.put(
        `/api/v1/workspaces/${activeWorkspaceId}/members/${memberId}/role`,
        { role: newRole },
      );
      toast.success(t('workspace.members.toasts.roleChangeSuccess'));
      await loadMembers();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || t('workspace.members.toasts.roleChangeError'));
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!activeWorkspaceId) return;
    try {
      await api.delete(
        `/api/v1/workspaces/${activeWorkspaceId}/members/${memberId}`,
      );
      toast.success(t('workspace.members.toasts.removeSuccess'));
      await loadMembers();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || t('workspace.members.toasts.removeError'));
    }
  };

  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    members.forEach((m) => {
      counts[m.role] = (counts[m.role] || 0) + 1;
    });
    return counts;
  }, [members]);

  const filteredData = useMemo(() => {
    return members.filter((m) => {
      const matchSearch =
        !searchQuery ||
        (m.user_name ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.user_phone ?? '').includes(searchQuery);
      const matchRole =
        selectedRoles.length === 0 || selectedRoles.includes(m.role);
      return matchSearch && matchRole;
    });
  }, [members, searchQuery, selectedRoles]);

  const columns = useMemberColumns(handleChangeRole, handleRemoveMember);

  const table = useReactTable({
    columns,
    data: filteredData,
    pageCount: Math.ceil((filteredData.length || 0) / pagination.pageSize),
    getRowId: (row) => row.id,
    state: { pagination, sorting },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return {
    activeWorkspace,
    members,
    loading,
    inviteOpen,
    setInviteOpen,
    invitePhone,
    setInvitePhone,
    inviteRole,
    setInviteRole,
    inviting,
    searchQuery,
    setSearchQuery,
    selectedRoles,
    setSelectedRoles,
    roleCounts,
    filteredData,
    table,
    handleInvite,
  };
}
