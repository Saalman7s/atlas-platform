'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { DropdownMenu5 } from '@/app/components/partials/dropdown-menu/dropdown-menu-5';
import { DropdownMenu6 } from '@/app/components/partials/dropdown-menu/dropdown-menu-6';
import { EllipsisVertical, Monitor, Laptop, Smartphone, Tablet } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { api } from '@/lib/axios';

interface ILoginSessionsItem {
  id: string;
  device: string;
  browser: string;
  location: string;
  recent: string;
  isCurrent: boolean;
}
type ILoginSessionsItems = Array<ILoginSessionsItem>;

interface AuditLog {
  id: string;
  user_id: string;
  phone: string;
  event_type: string;
  severity: string;
  ip_address: string | null;
  user_agent: string | null;
  metadata: any;
  created_at: string;
}

// `t` is passed in because these helpers live outside the component; calling
// t() at module scope would freeze the strings at import time.
const parseUserAgent = (
  userAgent: string | null,
  t: (key: string) => string,
): { device: string; browser: string } => {
  const unknown = t('account.security.common.unknown');
  if (!userAgent) {
    return { device: unknown, browser: unknown };
  }

  const ua = userAgent.toLowerCase();

  let device = t('account.security.overview.loginSessions.desktop');
  if (ua.includes('iphone')) {
    device = 'iPhone';
  } else if (ua.includes('ipad')) {
    device = 'iPad';
  } else if (ua.includes('android') && ua.includes('mobile')) {
    device = 'Android';
  } else if (ua.includes('android')) {
    device = 'Android Tablet';
  } else if (ua.includes('macintosh') || ua.includes('mac os')) {
    device = 'Mac';
  } else if (ua.includes('windows')) {
    device = 'Windows';
  } else if (ua.includes('linux')) {
    device = 'Linux';
  }

  let browser = unknown;
  if (ua.includes('edg/') || ua.includes('edge')) {
    browser = 'Edge';
  } else if (ua.includes('chrome') && !ua.includes('edg')) {
    browser = 'Chrome';
  } else if (ua.includes('safari') && !ua.includes('chrome')) {
    browser = 'Safari';
  } else if (ua.includes('firefox')) {
    browser = 'Firefox';
  } else if (ua.includes('opera') || ua.includes('opr/')) {
    browser = 'Opera';
  }

  return { device, browser };
};

const formatRelativeTime = (
  dateString: string,
  t: (key: string, options?: Record<string, unknown>) => string,
): string => {
  const R = 'account.security.overview.loginSessions.relative.';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return t(`${R}justNow`);
  if (diffMins < 60) return t(`${R}minutes`, { count: diffMins });
  if (diffHours < 24) return t(`${R}hours`, { count: diffHours });
  if (diffDays === 0) return t(`${R}today`);
  if (diffDays === 1) return t(`${R}yesterday`);
  if (diffDays < 7) return t(`${R}days`, { count: diffDays });
  if (diffDays < 30)
    return t(`${R}weeks`, { count: Math.floor(diffDays / 7) });

  return t(`${R}months`, { count: Math.floor(diffDays / 30) });
};

const LoginSessions = () => {
  const { t } = useTranslation();
  const [rows, setRows] = useState<ILoginSessionsItems>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    const loadData = async () => {
      try {
        const { data } = await api.get<AuditLog[]>('/api/v1/auth/audit/logins?limit=5');
        const mapped = data.map((log, index) => {
          const { device, browser } = parseUserAgent(log.user_agent, t);
          return {
            id: log.id,
            device,
            browser,
            location: t('account.security.common.iran'),
            recent:
              index === 0
                ? t('account.security.overview.loginSessions.currentSession')
                : formatRelativeTime(log.created_at, t),
            isCurrent: index === 0,
          };
        });
        setRows(mapped);
        setTotalCount(data.length);
      } catch (err) {
        console.error('Error loading login sessions:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [t]);

  const renderItem = (row: ILoginSessionsItem, index: number) => {
    return (
      <TableRow key={index}>
        <TableCell>
          <div className="flex items-center grow gap-2.5">
            <div className="flex flex-col gap-0.5">
              <Link
                href="#"
                className="text-sm font-medium text-mono hover:text-primary-actives"
              >
                {row.device}
              </Link>
              <span className="text-xs font-normal text-secondary-foreground">
                {row.browser}
              </span>
            </div>
          </div>
        </TableCell>
        <TableCell className="text-end text-secondary-foreground font-normal">
          {row.location}
        </TableCell>
        <TableCell className="text-end text-secondary-foreground font-normal">
          {row.recent}
        </TableCell>
        <TableCell className="pr-7.5!">
          <DropdownMenu5
            trigger={
              <Button variant="ghost" mode="icon">
                <EllipsisVertical />
              </Button>
            }
          />
        </TableCell>
      </TableRow>
    );
  };

  if (loading) {
    return (
      <Card className="min-w-full">
        <CardHeader>
          <CardTitle>
            {t('account.security.overview.loginSessions.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 text-center text-muted-foreground">
          {t('account.security.common.loading')}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>
          {t('account.security.overview.loginSessions.title')}
        </CardTitle>
        <DropdownMenu6
          trigger={
            <Button variant="ghost" mode="icon">
              <EllipsisVertical />
            </Button>
          }
        />
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto p-0">
        <div className="kt-scrollable-auto">
          <Table className="align-middle text-secondary-foreground text-sm">
            <TableHeader>
              <TableRow className="bg-accent/60">
                <TableHead className="text-start min-w-48 h-10">
                  {t('account.security.overview.loginSessions.columnDevice')}
                </TableHead>
                <TableHead className="text-end min-w-20 h-10">
                  {t('account.security.overview.loginSessions.columnLocation')}
                </TableHead>
                <TableHead className="text-end min-w-20 h-10">
                  {t('account.security.overview.loginSessions.columnRecent')}
                </TableHead>
                <TableHead className="text-end w-[70px] h-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => {
                return renderItem(row, index);
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
      <CardFooter className="justify-center">
        <Button mode="link" underlined="dashed" asChild>
          <Link href="/account/security/security-log">
            {t('account.security.overview.loginSessions.viewAll')}
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
};

export { LoginSessions, type ILoginSessionsItem, type ILoginSessionsItems };
