// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/teams/components/teams.tsx
'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { api } from '@/lib/axios';
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  PaginationState,
  RowSelectionState,
} from '@tanstack/react-table';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardFooter,
  CardHeader,
  CardHeading,
  CardTable,
} from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import {
  DataGridTable,
  DataGridTableRowSelect,
  DataGridTableRowSelectAll,
} from '@/components/ui/data-grid-table';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/common/user-avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Search, X, MoreVertical } from 'lucide-react';
import { RiErrorWarningFill } from '@remixicon/react';
import { formatDate } from '@/lib/helpers';

interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: string;
  joined_at: string;
  user_phone: string | null;
  user_name: string | null;
  user_avatar_url: string | null;
}

function getWorkspaceRoleLabels(t: TFunction): Record<string, string> {
  return {
    owner: t('admin.workspaceDetail.membersList.roles.owner'),
    admin: t('admin.workspaceDetail.membersList.roles.admin'),
    member: t('admin.workspaceDetail.membersList.roles.member'),
  };
}

export function MembersContent({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation();
  const workspaceRoleLabels = getWorkspaceRoleLabels(t);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'joined_at', desc: true },
  ]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const membersRes = await api.get<WorkspaceMember[]>(
        `/api/v1/admin/workspaces/${workspaceId}/members`
      );
      setMembers(Array.isArray(membersRes.data) ? membersRes.data : []);
    } catch (err: unknown) {
      console.error('Error fetching members:', err);
      setError(t('admin.workspaceDetail.membersContent.fetchError'));
    } finally {
      setIsLoading(false);
    }
  }, [workspaceId, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return members;

    const searchLower = searchQuery.toLowerCase();
    return members.filter(
      (m) =>
        (m.user_name && m.user_name.toLowerCase().includes(searchLower)) ||
        (m.user_phone && m.user_phone.includes(searchLower)) ||
        workspaceRoleLabels[m.role]?.toLowerCase().includes(searchLower)
    );
  }, [members, searchQuery]);

  const columns = useMemo<ColumnDef<WorkspaceMember>[]>(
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
        accessorKey: 'user_name',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.users.table.user')} />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <UserAvatar
              src={row.original.user_avatar_url || undefined}
              name={row.original.user_name || row.original.user_phone || t('admin.workspaceDetail.membersList.user')}
              phone={row.original.user_phone || ''}
              size="sm"
            />
            <div>
              <p className="text-sm font-medium">
                {row.original.user_name || t('admin.users.table.noName')}
              </p>
              <p className="text-xs text-muted-foreground font-mono">
                {row.original.user_phone}
              </p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'role',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.workspaceDetail.membersList.role')} />
        ),
        cell: ({ row }) => (
          <Badge variant="outline">
            {workspaceRoleLabels[row.original.role] || row.original.role}
          </Badge>
        ),
      },
      {
        accessorKey: 'joined_at',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.users.table.joinDate')} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {formatDate(row.original.joined_at)}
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
                <DropdownMenuItem>{t('admin.workspaceDetail.membersContent.viewProfile')}</DropdownMenuItem>
                <DropdownMenuItem>{t('admin.workspaceDetail.membersContent.changeRole')}</DropdownMenuItem>
                <DropdownMenuItem className="text-destructive">
                  {t('admin.workspaceDetail.membersContent.removeFromWorkspace')}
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
    [t, workspaceRoleLabels]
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
                  placeholder={t('admin.workspaceDetail.membersContent.searchPlaceholder')}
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
