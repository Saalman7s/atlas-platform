'use client';

import { useEffect, useMemo, useState } from 'react';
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
import { api } from '@/lib/axios';
import { AuditLog, IData, mapAuditLogToIData } from './security-log-shared';
import { useSecurityLogColumns } from './security-log-columns';

export function useSecurityLog() {
  const { t } = useTranslation();
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'timestamp', desc: true },
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverities, setSelectedSeverities] = useState<string[]>([]);
  const [data, setData] = useState<IData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadLogs = async () => {
      try {
        const { data: logs } = await api.get<AuditLog[]>(
          '/api/v1/auth/audit/logins?limit=100',
        );
        const mappedData = logs.map((log) => mapAuditLogToIData(log, t));
        setData(mappedData);
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.detail || t('account.security.log.loadError'));
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    loadLogs();
  }, [t]);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const matchesSearch =
        searchQuery === '' ||
        item.eventType.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.actionTaken.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sourceIp.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.device.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.device.browser.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesSeverity =
        selectedSeverities.length === 0 ||
        selectedSeverities.includes(item.severity.label);

      return matchesSearch && matchesSeverity;
    });
  }, [data, searchQuery, selectedSeverities]);

  const severityCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    data.forEach((item) => {
      const severity = item.severity.label;
      counts[severity] = (counts[severity] || 0) + 1;
    });
    return counts;
  }, [data]);

  const handleSeverityChange = (checked: boolean, severity: string) => {
    setSelectedSeverities((prev) =>
      checked ? [...prev, severity] : prev.filter((s) => s !== severity),
    );
  };

  const columns = useSecurityLogColumns();

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    state: {
      pagination,
      sorting,
    },
  });

  return {
    table,
    filteredData,
    searchQuery,
    setSearchQuery,
    loading,
    error,
    selectedSeverities,
    severityCounts,
    handleSeverityChange,
  };
}
