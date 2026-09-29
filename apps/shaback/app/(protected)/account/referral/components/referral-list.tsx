// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/invite-a-friend/components/invites.tsx
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Card,
  CardHeader,
  CardHeading,
  CardTable,
  CardToolbar,
  CardFooter,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { DataGrid, useDataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { api } from '@/lib/axios';
import { Search } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { faIR } from 'date-fns/locale';
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';

interface ReferralItem {
  id: string;
  referred_user_name: string | null;
  referred_user_email: string | null;
  status: string;
  created_at: string;
  activated_at: string | null;
  converted_at: string | null;
  referrer_reward_type: string;
  referrer_reward_value: number;
  referrer_reward_applied: boolean;
}

interface ReferralListData {
  referrals: ReferralItem[];
  total: number;
}

const statusVariants: Record<
  string,
  'success' | 'warning' | 'destructive' | 'secondary'
> = {
  PENDING: 'secondary',
  ACTIVE: 'warning',
  CONVERTED: 'success',
  REWARDED: 'success',
  EXPIRED: 'destructive',
};

// `t` is threaded in because this map is built outside the component; calling
// t() at module scope would freeze the labels at import time.
const getStatusLabels = (
  t: (key: string) => string,
): Record<string, string> => ({
  PENDING: t('account.referral.list.status.pending'),
  ACTIVE: t('account.referral.list.status.active'),
  CONVERTED: t('account.referral.list.status.converted'),
  REWARDED: t('account.referral.list.status.rewarded'),
  EXPIRED: t('account.referral.list.status.expired'),
});

export function ReferralList() {
  const { t } = useTranslation();
  const [data, setData] = useState<ReferralListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'created_at', desc: true },
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showActiveOnly, setShowActiveOnly] = useState(false);

  useEffect(() => {
    const fetchReferrals = async () => {
      try {
        const response = await api.get('/api/v1/referrals/my-referrals');
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch referrals:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchReferrals();
  }, []);

  const filteredData = useMemo(() => {
    if (!data) return [];

    return data.referrals.filter((item) => {
      const matchesActive = !showActiveOnly || item.status === 'ACTIVE';
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch =
        !searchQuery ||
        item.referred_user_name?.toLowerCase().includes(searchLower) ||
        item.referred_user_email?.toLowerCase().includes(searchLower);

      return matchesActive && matchesSearch;
    });
  }, [data, searchQuery, showActiveOnly]);

  const columns = useMemo<ColumnDef<ReferralItem>[]>(
    () => [
      {
        id: 'member',
        accessorFn: (row) => row.referred_user_name,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('account.referral.list.columnUser')} column={column} />
        ),
        cell: ({ row }) => (
          <div className="flex flex-col gap-0.5">
            <span className="leading-none font-medium text-sm text-mono">
              {row.original.referred_user_name || t('account.referral.list.newUser')}
            </span>
            {row.original.referred_user_email && (
              <span className="text-sm text-secondary-foreground font-normal">
                {row.original.referred_user_email}
              </span>
            )}
          </div>
        ),
        enableSorting: true,
        size: 250,
      },
      {
        id: 'status',
        accessorFn: (row) => row.status,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('account.referral.list.columnStatus')} column={column} />
        ),
        cell: ({ row }) => (
          <Badge
            variant={statusVariants[row.original.status] || 'secondary'}
            appearance="light"
          >
            {getStatusLabels(t)[row.original.status] || row.original.status}
          </Badge>
        ),
        enableSorting: true,
        size: 140,
      },
      {
        id: 'reward',
        accessorFn: (row) => row.referrer_reward_applied,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('account.referral.list.columnReward')} column={column} />
        ),
        cell: ({ row }) =>
          row.original.referrer_reward_applied ? (
            <Badge variant="success" appearance="light">
              {t('account.referral.list.rewardReceived')}
            </Badge>
          ) : (
            <span className="text-secondary-foreground font-normal">-</span>
          ),
        enableSorting: true,
        size: 120,
      },
      {
        id: 'created_at',
        accessorFn: (row) => row.created_at,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('account.referral.list.columnDate')} column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-secondary-foreground font-normal">
            {formatDistanceToNow(new Date(row.original.created_at), {
              addSuffix: true,
              locale: faIR,
            })}
          </span>
        ),
        enableSorting: true,
        size: 160,
      },
    ],
    [t],
  );

  const table = useReactTable({
    columns,
    data: filteredData,
    pageCount: Math.ceil((filteredData?.length || 0) / pagination.pageSize),
    getRowId: (row: ReferralItem) => String(row.id),
    state: {
      pagination,
      sorting,
    },
    columnResizeMode: 'onChange',
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const Toolbar = () => {
    return (
      <CardToolbar>
        <Label htmlFor="active-only" className="text-sm">
          {t('account.referral.list.activeOnly')}
        </Label>
        <Switch
          size="sm"
          id="active-only"
          checked={showActiveOnly}
          onCheckedChange={setShowActiveOnly}
        />
      </CardToolbar>
    );
  };

  if (loading) {
    return (
      <DataGrid table={table} recordCount={0}>
        <Card>
          <CardHeader>
            <CardHeading>
              <span className="text-base font-semibold text-mono">
                {t('account.referral.list.title')}
              </span>
            </CardHeading>
          </CardHeader>
          <CardTable>
            <div className="text-center py-8 text-muted-foreground">
              {t('common.messages.loading')}
            </div>
          </CardTable>
        </Card>
      </DataGrid>
    );
  }

  if (!data || data.referrals.length === 0) {
    return (
      <DataGrid table={table} recordCount={0}>
        <Card>
          <CardHeader>
            <CardHeading>
              <span className="text-base font-semibold text-mono">
                {t('account.referral.list.title')}
              </span>
            </CardHeading>
          </CardHeader>
          <CardTable>
            <div className="text-center py-8 text-muted-foreground">
              {t('account.referral.list.emptyState')}
            </div>
          </CardTable>
        </Card>
      </DataGrid>
    );
  }

  return (
    <DataGrid
      table={table}
      recordCount={filteredData.length}
      tableLayout={{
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
                  placeholder={t('account.referral.list.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="ps-9 w-40"
                />
              </div>
              <span className="text-sm text-secondary-foreground font-normal">
                {data.total} {t('account.referral.list.countSuffix')}
              </span>
            </div>
          </CardHeading>
          <Toolbar />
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
