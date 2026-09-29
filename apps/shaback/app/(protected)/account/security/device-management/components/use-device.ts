'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  PaginationState,
  SortingState,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { toast } from 'sonner';
import { api } from '@/lib/axios';
import { IData, UserSession, mapSessionToIData } from './device-shared';
import { useDeviceColumns } from './device-columns';

export function useDevice() {
  const { t } = useTranslation();
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [data, setData] = useState<IData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingDevice, setEditingDevice] = useState<IData | null>(null);
  const [editName, setEditName] = useState('');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [showRevokeAllDialog, setShowRevokeAllDialog] = useState(false);
  const [isRevokingAll, setIsRevokingAll] = useState(false);

  const loadSessions = useCallback(async () => {
    try {
      const { data: sessions } = await api.get<UserSession[]>(
        '/api/v1/auth/sessions',
      );
      const mappedData = sessions.map((session) =>
        mapSessionToIData(session, t),
      );
      setData(mappedData);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.detail || t('account.security.deviceManagement.loadError'));
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const displayName = item.customName || item.device.name;
      const matchesSearch =
        searchQuery === '' ||
        displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.device.browser.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.ipAddress.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.location.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesSearch;
    });
  }, [data, searchQuery]);

  const handleEditClick = useCallback((device: IData) => {
    setEditingDevice(device);
    setEditName(device.customName || device.device.name);
    setIsEditDialogOpen(true);
  }, []);

  const handleSaveEdit = useCallback(() => {
    if (editingDevice) {
      setData((prev) =>
        prev.map((item) =>
          item.id === editingDevice.id ? { ...item, customName: editName } : item,
        ),
      );
      toast.success(t('account.security.deviceManagement.editSuccess'));
      setIsEditDialogOpen(false);
      setEditingDevice(null);
      setEditName('');
    }
  }, [editingDevice, editName, t]);

  const handleDelete = useCallback(
    async (deviceId: string, deviceName: string) => {
      try {
        await api.post(`/api/v1/auth/sessions/${deviceId}/revoke`);
        await loadSessions();
        toast.success(t('account.security.deviceManagement.revokeSuccess', { device: deviceName }));
      } catch (err: any) {
        toast.error(err?.response?.data?.detail || t('account.security.deviceManagement.revokeError'));
      }
    },
    [loadSessions, t],
  );

  const handleRevokeAll = useCallback(async () => {
    setIsRevokingAll(true);
    try {
      await api.post('/api/v1/auth/sessions/revoke-all');
      await loadSessions();
      toast.success(t('account.security.deviceManagement.revokeAllSuccess'));
      setShowRevokeAllDialog(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || t('account.security.deviceManagement.revokeAllError'));
    } finally {
      setIsRevokingAll(false);
    }
  }, [loadSessions, t]);

  const columns = useDeviceColumns({
    onEditClick: handleEditClick,
    onDelete: handleDelete,
  });

  const table = useReactTable({
    columns,
    data: filteredData,
    pageCount: Math.ceil((filteredData?.length || 0) / pagination.pageSize),
    getRowId: (row: IData) => row.id,
    state: {
      pagination,
      sorting,
    },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return {
    table,
    filteredData,
    searchQuery,
    setSearchQuery,
    loading,
    error,
    editingDevice,
    editName,
    setEditName,
    isEditDialogOpen,
    setIsEditDialogOpen,
    showRevokeAllDialog,
    setShowRevokeAllDialog,
    isRevokingAll,
    handleSaveEdit,
    handleRevokeAll,
  };
}
