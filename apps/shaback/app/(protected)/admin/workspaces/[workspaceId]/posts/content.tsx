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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Search, X, MoreVertical } from 'lucide-react';
import { RiErrorWarningFill } from '@remixicon/react';
import { formatDate } from '@/lib/helpers';
import { useRouter } from 'next/navigation';

interface Post {
  id: string;
  title: string;
  status: string;
  scheduled_at: string | null;
  published_at: string | null;
  created_at: string;
}

function getStatusLabels(t: TFunction): Record<string, string> {
  return {
    draft: t('admin.workspaceDetail.postsList.status.draft'),
    scheduled: t('admin.workspaceDetail.postsList.status.scheduled'),
    published: t('admin.workspaceDetail.postsList.status.published'),
    failed: t('admin.workspaceDetail.postsList.status.failed'),
  };
}

const statusVariants: Record<string, 'secondary' | 'success' | 'destructive' | 'outline'> = {
  draft: 'secondary',
  scheduled: 'outline',
  published: 'success',
  failed: 'destructive',
};

export function PostsContent({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation();
  const statusLabels = getStatusLabels(t);
  const router = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);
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

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const postsRes = await api.get<Post[]>(
        `/api/v1/admin/workspaces/${workspaceId}/posts?limit=100`
      );
      setPosts(Array.isArray(postsRes.data) ? postsRes.data : []);
    } catch (err: unknown) {
      console.error('Error fetching posts:', err);
      setError(t('admin.workspaceDetail.postsContent.fetchError'));
    } finally {
      setIsLoading(false);
    }
  }, [workspaceId, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return posts;

    const searchLower = searchQuery.toLowerCase();
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(searchLower) ||
        statusLabels[p.status]?.toLowerCase().includes(searchLower)
    );
  }, [posts, searchQuery]);

  const columns = useMemo<ColumnDef<Post>[]>(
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
        accessorKey: 'title',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.workspaceDetail.postsContent.postTitle')} />
        ),
        cell: ({ row }) => (
          <span className="font-medium">{row.original.title}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.dashboard.table.status')} />
        ),
        cell: ({ row }) => (
          <Badge variant={statusVariants[row.original.status] || 'secondary'}>
            {statusLabels[row.original.status] || row.original.status}
          </Badge>
        ),
      },
      {
        accessorKey: 'scheduled_at',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.workspaceDetail.postsContent.scheduling')} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.scheduled_at
              ? formatDate(row.original.scheduled_at)
              : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'published_at',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title={t('admin.workspaceDetail.postsContent.publishDate')} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.published_at
              ? formatDate(row.original.published_at)
              : '—'}
          </span>
        ),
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
                <DropdownMenuItem
                  onClick={() =>
                    router.push(
                      `/admin/workspaces/${workspaceId}/posts/${row.original.id}`
                    )
                  }
                >
                  {t('admin.workspaces.viewDetails')}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    router.push(`/posts/${row.original.id}/edit`)
                  }
                >
                  {t('admin.plans.edit')}
                </DropdownMenuItem>
                <DropdownMenuItem className="text-destructive">
                  {t('admin.workspaceDetail.postsContent.deletePost')}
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
    [t, statusLabels, router, workspaceId]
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
                  placeholder={t('admin.workspaceDetail.postsContent.searchPlaceholder')}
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
