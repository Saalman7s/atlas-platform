'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { api } from '@/lib/axios';
import { useWorkspaceCapabilities } from '@/hooks/use-workspace-capabilities';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTable,
  CardTitle,
  CardToolbar,
} from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Lock, Users } from 'lucide-react';
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';

interface TeamRow {
  id: string;
  name: string;
  members_count: number;
  created_at: string;
}

function getSampleTeams(t: (key: string) => string): TeamRow[] {
  return [
    { id: 'sample-1', name: t('components.teams.sampleTeams.contentProduction'), members_count: 5, created_at: '۱۴۰۴/۰۲/۱۲' },
    { id: 'sample-2', name: t('components.teams.sampleTeams.supportAndResponse'), members_count: 3, created_at: '۱۴۰۴/۰۲/۱۸' },
    { id: 'sample-3', name: t('components.teams.sampleTeams.graphicDesign'), members_count: 2, created_at: '۱۴۰۴/۰۳/۰۱' },
    { id: 'sample-4', name: t('components.teams.sampleTeams.marketingAdvertising'), members_count: 4, created_at: '۱۴۰۴/۰۳/۰۹' },
  ];
}

const Teams = () => {
  const { t } = useTranslation();
  const { hasTeams, activeWorkspaceId } = useWorkspaceCapabilities();
  const [teams, setTeams] = useState<TeamRow[] | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 5,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'created_at', desc: true },
  ]);

  useEffect(() => {
    if (!hasTeams || !activeWorkspaceId) return;
    let cancelled = false;

    api
      .get<TeamRow[]>(`/api/v1/workspaces/${activeWorkspaceId}/teams`)
      .then(({ data }) => {
        if (!cancelled) setTeams(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setTeams([]);
      });

    return () => {
      cancelled = true;
    };
  }, [hasTeams, activeWorkspaceId]);

  const SAMPLE_TEAMS = useMemo(() => getSampleTeams(t), [t]);
  const isSample = hasTeams && teams !== null && teams.length === 0;
  const rows = isSample ? SAMPLE_TEAMS : (teams ?? []);

  const columns = useMemo<ColumnDef<TeamRow>[]>(
    () => [
      {
        id: 'name',
        accessorFn: (row) => row.name,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('components.teams.columns.teamName')} column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-medium text-sm text-mono">{row.original.name}</span>
        ),
        enableSorting: true,
        size: 280,
        meta: {
          skeleton: <Skeleton className="h-4 w-31.25" />,
        },
      },
      {
        id: 'members_count',
        accessorFn: (row) => row.members_count,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('components.teams.columns.memberCount')} column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-secondary-foreground">
            {row.original.members_count.toLocaleString('fa-IR')} {t('components.teams.memberUnit')}
          </span>
        ),
        enableSorting: true,
        size: 135,
        meta: {
          skeleton: <Skeleton className="h-5 w-15" />,
        },
      },
      {
        id: 'created_at',
        accessorFn: (row) => row.created_at,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('components.teams.columns.creationDate')} column={column} />
        ),
        cell: ({ row }) => row.original.created_at,
        enableSorting: true,
        size: 135,
        meta: {
          skeleton: <Skeleton className="h-5 w-17.5" />,
        },
      },
    ],
    [t],
  );

  const table = useReactTable({
    columns,
    data: rows,
    pageCount: Math.ceil((rows.length || 0) / pagination.pageSize),
    getRowId: (row: TeamRow) => row.id,
    state: { pagination, sorting },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (!hasTeams) {
    const editPath = activeWorkspaceId ? `/workspace/${activeWorkspaceId}/edit` : '/workspace/all';
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 p-6 text-center">
          <div className="flex items-center justify-center size-16 rounded-full bg-primary/10">
            <Lock className="text-primary" size={32} />
          </div>
          <div className="flex flex-col gap-2 items-center">
            <h3 className="text-xl font-semibold text-mono">{t('components.teams.title')}</h3>
            <p className="text-sm text-muted-foreground">
              {t('components.teams.locked.description')}
            </p>
          </div>
          <Button asChild size="sm">
            <Link href={editPath}>{t('components.teams.locked.upgradeButton')}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <DataGrid
      table={table}
      recordCount={rows.length}
      tableLayout={{ cellBorder: true }}
    >
      <Card>
        <CardHeader className="py-3.5">
          <CardTitle>{t('components.teams.title')}</CardTitle>
          {isSample && (
            <CardToolbar>
              <Badge variant="secondary" appearance="light" size="sm">
                {t('components.teams.sampleBadge')}
              </Badge>
            </CardToolbar>
          )}
        </CardHeader>
        <CardTable>
          <ScrollArea>
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>
        <CardFooter>
          {isSample ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users size={16} />
              {t('components.teams.sampleHint')}
            </div>
          ) : (
            <DataGridPagination />
          )}
        </CardFooter>
      </Card>
    </DataGrid>
  );
};

export { Teams };
