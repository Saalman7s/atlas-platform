'use client';

export const dynamic = 'force-dynamic';

import { Fragment, useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import {
  Users,
  Building2,
  TrendingUp,
  Send,
  AlertTriangle,
  LayoutDashboard,
} from 'lucide-react';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Container } from '@/components/common/container';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { LoaderCircleIcon } from 'lucide-react';
import { RiErrorWarningFill } from '@remixicon/react';
import { api } from '@/lib/axios';
import { useAccessStore } from '@/store/accessStore';
import { formatDateTime } from '@/lib/helpers';
import type { TFunction } from 'i18next';

interface AdminStats {
  total_users: number;
  active_users: number;
  total_workspaces: number;
  active_channels: number;
  posts_this_month: number;
  revenue_this_month: number;
  failed_posts: number;
}

interface RecentUser {
  id: string;
  phone: string;
  full_name: string | null;
  email: string | null;
  is_active: boolean;
  is_admin: boolean;
  created_at: string;
  roles: { name: string; slug: string }[];
}

interface RecentPayment {
  id: string;
  workspace_id: string;
  gateway: string;
  status: string;
  amount: number;
  currency: string;
  invoice_number: string;
  created_at: string;
}

function formatPriceToman(amount: number, t: TFunction): string {
  return new Intl.NumberFormat('fa-IR').format(amount) + ' ' + t('admin.dashboard.toman');
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  subtitle,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  subtitle?: string;
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
            )}
          </div>
          <div className={`p-3 rounded-xl ${color}`}>
            <Icon className="size-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const permissions = useAccessStore((state) => state.permissions);
  const fetchAccess = useAccessStore((state) => state.fetchAccess);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([]);
  const [failedPayments, setFailedPayments] = useState<RecentPayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canRead = permissions.includes('users.read');

  useEffect(() => {
    fetchAccess();
  }, [fetchAccess]);

  useEffect(() => {
    if (!canRead) return;

    const fetchAll = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [statsRes, usersRes, paymentsRes] = await Promise.all([
          api.get<AdminStats>('/api/v1/admin/stats'),
          api.get<RecentUser[]>('/api/v1/users/', {
            params: { limit: 5, offset: 0, active_only: false },
          }),
          api.get<RecentPayment[]>('/api/v1/admin/payments', {
            params: { status: 'failed', limit: 5 },
          }),
        ]);
        setStats(statsRes.data);
        setRecentUsers(usersRes.data);
        setFailedPayments(paymentsRes.data);
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { detail?: string } } })?.response?.data
            ?.detail || t('admin.dashboard.fetchError');
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAll();
  }, [canRead, t]);

  if (!canRead) {
    return (
      <Container>
        <Alert variant="destructive">
          <AlertIcon>
            <RiErrorWarningFill />
          </AlertIcon>
          <AlertTitle>{t('admin.dashboard.noAccess')}</AlertTitle>
        </Alert>
      </Container>
    );
  }

  if (isLoading) {
    return (
      <Container>
        <div className="flex items-center justify-center py-20">
          <LoaderCircleIcon className="size-8 animate-spin text-muted-foreground" />
        </div>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <Alert variant="destructive">
          <AlertIcon>
            <RiErrorWarningFill />
          </AlertIcon>
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      </Container>
    );
  }

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('admin.dashboard.title')} />
            <ToolbarDescription>
              {t('admin.dashboard.description')}
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/users">{t('admin.dashboard.manageUsers')}</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title={t('admin.dashboard.stats.activeUsers')}
              value={stats?.active_users ?? 0}
              icon={Users}
              color="bg-blue-500"
              subtitle={t('admin.dashboard.stats.ofTotalUsers', { count: stats?.total_users ?? 0 })}
            />
            <StatCard
              title={t('admin.dashboard.stats.workspaces')}
              value={stats?.total_workspaces ?? 0}
              icon={Building2}
              color="bg-purple-500"
              subtitle={t('admin.dashboard.stats.activeChannels', { count: stats?.active_channels ?? 0 })}
            />
            <StatCard
              title={t('admin.dashboard.stats.revenueThisMonth')}
              value={formatPriceToman(stats?.revenue_this_month ?? 0, t)}
              icon={TrendingUp}
              color="bg-green-500"
            />
            <StatCard
              title={t('admin.dashboard.stats.postsSent')}
              value={stats?.posts_this_month ?? 0}
              icon={Send}
              color="bg-orange-500"
              subtitle={
                (stats?.failed_posts ?? 0) > 0
                  ? t('admin.dashboard.stats.failedPosts', { count: stats?.failed_posts })
                  : t('admin.dashboard.stats.allSucceeded')
              }
            />
          </div>

          {/* Failed posts alert */}
          {(stats?.failed_posts ?? 0) > 0 && (
            <Alert variant="warning">
              <AlertIcon>
                <AlertTriangle className="size-4" />
              </AlertIcon>
              <AlertTitle>
                {t('admin.dashboard.failedPostsAlert', { count: stats?.failed_posts })}
              </AlertTitle>
            </Alert>
          )}

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Recent Users */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base">{t('admin.dashboard.recentUsersTitle')}</CardTitle>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin/users">{t('admin.dashboard.viewAll')}</Link>
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('admin.dashboard.table.user')}</TableHead>
                      <TableHead>{t('admin.dashboard.table.status')}</TableHead>
                      <TableHead>{t('admin.dashboard.table.registeredAt')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentUsers.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={3}
                          className="text-center text-muted-foreground py-6"
                        >
                          {t('admin.dashboard.noUsersFound')}
                        </TableCell>
                      </TableRow>
                    ) : (
                      recentUsers.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell>
                            <div>
                              <Link
                                href={`/admin/users/${u.id}`}
                                className="font-medium hover:underline"
                              >
                                {u.full_name || u.phone}
                              </Link>
                              <p className="text-xs text-muted-foreground">
                                {u.phone}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={u.is_active ? 'success' : 'secondary'}
                            >
                              {u.is_active ? t('admin.dashboard.active') : t('admin.dashboard.inactive')}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {formatDateTime(u.created_at)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Failed Payments */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base">{t('admin.dashboard.failedPaymentsTitle')}</CardTitle>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin/payments">{t('admin.dashboard.viewAll')}</Link>
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('admin.dashboard.table.invoiceNumber')}</TableHead>
                      <TableHead>{t('admin.dashboard.table.gateway')}</TableHead>
                      <TableHead>{t('admin.dashboard.table.amount')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {failedPayments.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={3}
                          className="text-center text-muted-foreground py-6"
                        >
                          {t('admin.dashboard.noFailedPayments')}
                        </TableCell>
                      </TableRow>
                    ) : (
                      failedPayments.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="text-sm font-mono">
                            {p.invoice_number}
                          </TableCell>
                          <TableCell className="text-sm">
                            {p.gateway === 'zibal' ? t('admin.dashboard.gatewayZibal') : p.gateway}
                          </TableCell>
                          <TableCell className="text-sm">
                            {formatPriceToman(p.amount, t)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </div>
      </Container>
    </Fragment>
  );
}
