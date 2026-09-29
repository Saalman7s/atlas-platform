// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/teams/components/teams.tsx
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useAccessStore } from '@/store/accessStore';
import { RiErrorWarningFill } from '@remixicon/react';
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  PaginationState,
  RowSelectionState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { Eye, MoreVertical, Search, X } from 'lucide-react';
import { api } from '@/lib/axios';
import { formatDate } from '@/lib/helpers';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardFooter,
  CardHeader,
  CardHeading,
  CardTable,
} from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import {
  DataGridTable,
  DataGridTableRowSelect,
  DataGridTableRowSelectAll,
} from '@/components/ui/data-grid-table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';

interface WorkspaceListItem {
  id: string;
  name: string;
  slug: string;
  type: 'personal' | 'team' | 'organization';
  owner_id: string;
  owner_name: string | null;
  owner_phone: string;
  subscription_plan_name: string | null;
  members_count: number;
  channels_count: number;
  posts_count: number;
  created_at: string;
}

function getWorkspaceTypeLabels(t: TFunction): Record<string, string> {
  return {
    personal: t('admin.plans.workspaceTypes.personal'),
    team: t('admin.plans.workspaceTypes.team'),
    organization: t('admin.plans.workspaceTypes.organization'),
  };
}

export function WorkspacesContent() {
  const { t } = useTranslation();
  const workspaceTypeLabels = getWorkspaceTypeLabels(t);
  const permissions = useAccessStore((state) => state.permissions);
  const fetchAccess = useAccessStore((state) => state.fetchAccess);
  const [workspaces, setWorkspaces] = useState<WorkspaceListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'created_at', desc: true },
  ]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const canRead = permissions.includes('users.read');

  useEffect(() => {
    fetchAccess();
  }, [fetchAccess]);

  const fetchData = useCallback(async () => {
    if (!canRead) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.get<WorkspaceListItem[]>(
        '/api/v1/admin/workspaces',
      );
      setWorkspaces(Array.isArray(response.data) ? response.data : []);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || t('admin.workspaces.fetchError');
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [canRead, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return workspaces;

    const searchLower = searchQuery.toLowerCase();
    return workspaces.filter(
      (w) =>
        w.name.toLowerCase().includes(searchLower) ||
        w.slug.toLowerCase().includes(searchLower) ||
        w.owner_phone.includes(searchLower) ||
        (w.owner_name && w.owner_name.toLowerCase().includes(searchLower)) ||
        (w.subscription_plan_name &&
          w.subscription_plan_name.toLowerCase().includes(searchLower)),
    );
  }, [workspaces, searchQuery]);

  const columns = useMemo<ColumnDef<WorkspaceListItem>[]>(
    () => [
      {
        id: 'select',
        header: () => <DataGridTableRowSelectAll />,
        cell: ({ row }) => <DataGridTableRowSelect row={row} />,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
        size: 60,
        meta: {
          headerClassName: 'w-[60px]',
          cellClassName: 'w-[60px]',
        },
      },
      {
        accessorKey: 'name',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.workspaces.table.name')} />
        ),
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <Link
              href={`/admin/workspaces/${row.original.id}`}
              className="font-medium hover:text-primary"
            >
              {row.original.name}
            </Link>
            <span className="text-xs text-muted-foreground">
              {row.original.slug}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'type',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.workspaces.table.type')} />
        ),
        cell: ({ row }) => (
          <Badge variant="outline">
            {workspaceTypeLabels[row.original.type] || row.original.type}
          </Badge>
        ),
      },
      {
        accessorKey: 'owner_phone',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.workspaces.table.owner')} />
        ),
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="text-sm">
              {row.original.owner_name || t('admin.users.table.noName')}
            </span>
            <span className="text-xs text-muted-foreground font-mono">
              {row.original.owner_phone}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'subscription_plan_name',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.workspaces.table.plan')} />
        ),
        cell: ({ row }) => (
          <span className="text-sm">
            {row.original.subscription_plan_name || t('admin.workspaces.freePlan')}
          </span>
        ),
      },
      {
        accessorKey: 'members_count',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.workspaces.table.members')} />
        ),
        cell: ({ row }) => (
          <span className="text-sm">{row.original.members_count}</span>
        ),
        size: 70,
        meta: {
          headerClassName: 'w-[70px]',
          cellClassName: 'w-[70px]',
        },
      },
      {
        accessorKey: 'channels_count',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.workspaces.table.channels')} />
        ),
        cell: ({ row }) => (
          <span className="text-sm">{row.original.channels_count}</span>
        ),
        size: 70,
        meta: {
          headerClassName: 'w-[70px]',
          cellClassName: 'w-[70px]',
        },
      },
      {
        accessorKey: 'posts_count',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.workspaces.table.posts')} />
        ),
        cell: ({ row }) => (
          <span className="text-sm">{row.original.posts_count}</span>
        ),
        size: 70,
        meta: {
          headerClassName: 'w-[70px]',
          cellClassName: 'w-[70px]',
        },
      },
      {
        accessorKey: 'created_at',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.workspaces.table.createdAt')} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {formatDate(row.original.created_at)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <div className="text-center">{t('admin.users.table.actions')}</div>,
        cell: ({ row }) => (
          <div className="flex justify-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button mode="icon" variant="ghost" size="sm">
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link href={`/admin/workspaces/${row.original.id}`}>
                    <Eye className="size-4 me-2" />
                    {t('admin.workspaces.viewDetails')}
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
        size: 60,
        meta: {
          headerClassName: 'w-[60px]',
          cellClassName: 'w-[60px]',
        },
      },
    ],
    [t, workspaceTypeLabels],
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    state: {
      pagination,
      sorting,
      rowSelection,
    },
  });

  if (!canRead) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{t('admin.workspaces.noAccess')}</AlertTitle>
      </Alert>
    );
  }

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{error}</AlertTitle>
      </Alert>
    );
  }

  return (
    <DataGrid
      table={table}
      recordCount={filteredData.length}
      tableLayout={{
        columnsPinnable: true,
        columnsMovable: true,
        columnsVisibility: true,
        cellBorder: true,
      }}
    >
      <Card>
        <CardHeader>
          <CardHeading>
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder={t('admin.workspaces.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="ps-9 w-60"
                />
                {searchQuery.length > 0 && (
                  <Button
                    mode="icon"
                    variant="ghost"
                    className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6"
                    onClick={() => setSearchQuery('')}
                  >
                    <X />
                  </Button>
                )}
              </div>
            </div>
          </CardHeading>
        </CardHeader>
        <CardTable>
          <ScrollArea>
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>
        <CardFooter>
          <DataGridPagination />
        </CardFooter>
      </Card>
    </DataGrid>
  );
}
