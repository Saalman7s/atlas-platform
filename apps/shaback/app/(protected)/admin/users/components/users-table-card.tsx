'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import type { UserRoleResponse } from '@/types';
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  SortingState,
  useReactTable,
  PaginationState,
} from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/common/user-avatar';
import { LoaderCircleIcon, Search } from 'lucide-react';
import { formatDate } from '@/lib/helpers';
import { getInitials } from '../admin-users-shared';

export interface UsersTableCardProps {
  users: UserRoleResponse[];
  isLoading: boolean;
  search: string;
  setSearch: (value: string) => void;
  activeFilter: string;
  setActiveFilter: (value: string) => void;
  fetchData: () => void;
  canUpdateUsers: boolean;
  pagination: PaginationState;
  setPagination: (updater: any) => void;
  sorting: SortingState;
  setSorting: (updater: any) => void;
  onOpenRoles: (user: UserRoleResponse) => void;
  onOpenResetDialog: (user: UserRoleResponse) => void;
}

export function UsersTableCard({
  users,
  isLoading,
  search,
  setSearch,
  activeFilter,
  setActiveFilter,
  fetchData,
  canUpdateUsers,
  pagination,
  setPagination,
  sorting,
  setSorting,
  onOpenRoles,
  onOpenResetDialog,
}: UsersTableCardProps) {
  const { t } = useTranslation();
  const columns = useMemo<ColumnDef<UserRoleResponse>[]>(
    () => [
      {
        accessorKey: 'full_name',
        id: 'full_name',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.users.table.user')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const user = row.original;
          const initials = getInitials(user.full_name, user.phone, t);
          return (
            <div className="flex items-center gap-3">
              <UserAvatar
                src={user.avatar_url}
                name={user.full_name}
                phone={user.phone}
                size="sm"
              />
              <div className="space-y-px">
                <div className="font-medium text-sm">{user.full_name || t('admin.users.table.noName')}</div>
                <div className="text-muted-foreground text-xs">{user.phone}</div>
              </div>
            </div>
          );
        },
        size: 280,
        meta: {
          headerTitle: t('admin.users.table.user'),
          skeleton: (
            <div className="flex items-center gap-3">
              <Skeleton className="size-9 rounded-full" />
              <div className="space-y-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ),
        },
        enableSorting: true,
        enableHiding: false,
      },
      {
        accessorKey: 'roles',
        id: 'roles',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.users.table.roles')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const user = row.original;
          return (
            <div className="flex flex-wrap gap-1.5">
              {user.roles.length === 0 ? (
                <span className="text-xs text-muted-foreground">{t('admin.users.table.noRoles')}</span>
              ) : (
                user.roles.map((role) => (
                  <Badge key={role.id} variant="secondary" className="text-xs">
                    {role.name}
                  </Badge>
                ))
              )}
            </div>
          );
        },
        size: 200,
        meta: {
          headerTitle: t('admin.users.table.roles'),
          skeleton: <Skeleton className="h-5 w-20" />,
        },
        enableSorting: false,
      },
      {
        accessorKey: 'is_active',
        id: 'is_active',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.dashboard.table.status')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const user = row.original;
          return (
            <Badge variant={user.is_active ? 'success' : 'destructive'} appearance="light">
              {user.is_active ? t('admin.dashboard.active') : t('admin.dashboard.inactive')}
            </Badge>
          );
        },
        size: 100,
        meta: {
          headerTitle: t('admin.dashboard.table.status'),
          skeleton: <Skeleton className="h-5 w-16" />,
        },
        enableSorting: true,
      },
      {
        accessorKey: 'created_at',
        id: 'created_at',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.users.table.joinDate')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const user = row.original;
          return (
            <span className="text-sm text-muted-foreground">
              {user.created_at ? formatDate(user.created_at) : '—'}
            </span>
          );
        },
        size: 140,
        meta: {
          headerTitle: t('admin.users.table.joinDate'),
          skeleton: <Skeleton className="h-4 w-24" />,
        },
        enableSorting: true,
      },
      {
        id: 'actions',
        header: () => <div className="text-center">{t('admin.users.table.actions')}</div>,
        cell: ({ row }) => {
          const user = row.original;
          return (
            <div className="flex items-center justify-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/users/${user.id}`}>{t('admin.users.table.details')}</Link>
              </Button>
              {canUpdateUsers && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenRoles(user);
                  }}
                >
                  {t('admin.users.table.roles')}
                </Button>
              )}
              {canUpdateUsers && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenResetDialog(user);
                  }}
                >
                  {t('admin.users.table.reset')}
                </Button>
              )}
            </div>
          );
        },
        size: 180,
        meta: {
          headerTitle: t('admin.users.table.actions'),
          skeleton: <Skeleton className="h-8 w-32 mx-auto" />,
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [canUpdateUsers, onOpenRoles, onOpenResetDialog, t],
  );

  const table = useReactTable({
    data: users,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    state: {
      pagination,
      sorting,
    },
    manualPagination: false,
    manualSorting: false,
  });

  const DataGridToolbar = () => {
    return (
      <CardHeader>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-wrap">
          <div className="relative grow max-w-xs">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder={t('admin.users.table.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="ps-9"
              disabled={isLoading}
            />
          </div>
          <Select value={activeFilter} onValueChange={setActiveFilter} disabled={isLoading}>
            <SelectTrigger className="w-full sm:w-[150px]">
              <SelectValue placeholder={t('admin.dashboard.table.status')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('admin.users.table.allUsers')}</SelectItem>
              <SelectItem value="active">{t('admin.dashboard.active')}</SelectItem>
              <SelectItem value="inactive">{t('admin.dashboard.inactive')}</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
            {isLoading && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
            {t('admin.users.table.refresh')}
          </Button>
        </div>
      </CardHeader>
    );
  };

  return (
    <DataGrid
      table={table}
      recordCount={users.length}
      isLoading={isLoading}
      tableLayout={{
        columnsResizable: true,
        columnsPinnable: false,
        columnsMovable: false,
        columnsVisibility: true,
      }}
      tableClassNames={{
        edgeCell: 'px-5',
      }}
    >
      <Card>
        <DataGridToolbar />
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
