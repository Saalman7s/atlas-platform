'use client';

import { useEffect, useState, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { DropdownMenu2 } from '@/app/components/partials/dropdown-menu/dropdown-menu-2';
import { EllipsisVertical, LogOut, Monitor, Laptop, Smartphone, Tablet } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { api } from '@/lib/axios';
import { toast } from 'sonner';

interface ITrustedDevicesItem {
  id: string;
  deviceIcon: ReactElement;
  browser: string;
  location: string;
  flag: string;
  device: string;
  datetime: string;
  isCurrent: boolean;
}
type ITrustedDevicesItems = Array<ITrustedDevicesItem>;

interface UserSession {
  id: string;
  jti: string;
  auth_method: string;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  is_current: boolean;
}

// `t` is passed in because this helper lives outside the component; calling
// t() at module scope would freeze the strings at import time.
const parseUserAgent = (
  userAgent: string | null,
  t: (key: string) => string,
): { browser: string; deviceIcon: ReactElement; device: string } => {
  const unknown = t('account.security.common.unknown');
  if (!userAgent) {
    return {
      browser: unknown,
      deviceIcon: <Monitor className="text-xl text-muted-foreground" />,
      device: unknown,
    };
  }

  const ua = userAgent.toLowerCase();

  let deviceIcon: ReactElement = <Monitor className="text-xl text-muted-foreground" />;
  let browser = unknown;
  
  if (ua.includes('chrome') && !ua.includes('edg')) {
    browser = 'Chrome';
  } else if (ua.includes('edg/') || ua.includes('edge')) {
    browser = 'Edge';
  } else if (ua.includes('safari') && !ua.includes('chrome')) {
    browser = 'Safari';
  } else if (ua.includes('firefox')) {
    browser = 'Firefox';
  } else if (ua.includes('opera') || ua.includes('opr/')) {
    browser = 'Opera';
  }

  let device = unknown;
  if (ua.includes('iphone')) {
    deviceIcon = <Smartphone className="text-xl text-muted-foreground" />;
    device = 'iOS';
  } else if (ua.includes('ipad')) {
    deviceIcon = <Tablet className="text-xl text-muted-foreground" />;
    device = 'iPadOS';
  } else if (ua.includes('android') && ua.includes('mobile')) {
    deviceIcon = <Smartphone className="text-xl text-muted-foreground" />;
    device = 'Android';
  } else if (ua.includes('android')) {
    deviceIcon = <Tablet className="text-xl text-muted-foreground" />;
    device = 'Android';
  } else if (ua.includes('macintosh') || ua.includes('mac os')) {
    deviceIcon = <Monitor className="text-xl text-muted-foreground" />;
    const match = ua.match(/mac os x (\d+)[_.](\d+)/);
    device = match ? `MacOS ${match[1]}.${match[2]}` : 'MacOS';
  } else if (ua.includes('windows')) {
    deviceIcon = <Laptop className="text-xl text-muted-foreground" />;
    device = 'Windows';
  } else if (ua.includes('linux')) {
    deviceIcon = <Laptop className="text-xl text-muted-foreground" />;
    device = 'Linux';
  }

  return { browser, deviceIcon, device };
};

const formatDateTime = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffHours < 24) {
    return new Intl.DateTimeFormat('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }
  
  return new Intl.DateTimeFormat('fa-IR', {
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

const TrustedDevices = () => {
  const { t } = useTranslation();
  const [items, setItems] = useState<ITrustedDevicesItems>([]);
  const [loading, setLoading] = useState(true);

  const loadSessions = async () => {
    try {
      const { data } = await api.get<UserSession[]>('/api/v1/auth/sessions');
      const mapped = data.slice(0, 3).map((session) => {
        const { browser, deviceIcon, device } = parseUserAgent(
          session.user_agent,
          t,
        );
        return {
          id: session.id,
          deviceIcon,
          browser,
          location: t('account.security.common.iran'),
          flag: 'iran.svg',
          device,
          datetime: t('account.security.overview.trustedDevices.activeSince', {
            time: formatDateTime(session.last_seen_at),
          }),
          isCurrent: session.is_current,
        };
      });
      setItems(mapped);
    } catch (err) {
      console.error('Error loading sessions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, [t]);

  const handleRevoke = async (sessionId: string, isCurrent: boolean) => {
    if (isCurrent) {
      toast.error(t('account.security.overview.trustedDevices.revokeCurrentError'));
      return;
    }

    try {
      await api.post(`/api/v1/auth/sessions/${sessionId}/revoke`);
      await loadSessions();
      toast.success(t('account.security.overview.trustedDevices.revokeSuccess'));
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || t('account.security.overview.trustedDevices.revokeError'));
    }
  };

  const renderItem = (item: ITrustedDevicesItem, index: number) => {
    return (
      <TableRow key={index}>
        <TableCell className="min-w-48 w-48">
          <div className="flex items-center gitem gap-2.5">
            <div className="flex items-center justify-center size-9">
              {item.deviceIcon}
            </div>
            <div className="flex flex-col">
              <div className="text-sm font-medium text-mono hover:text-primary-active mb-px">
                {item.browser}
              </div>
              <div className="flex gap-1.5">
                <span className="text-xs text-secondary-foreground">
                  {item.location}
                </span>
                <img
                  src={toAbsoluteUrl(`/media/flags/${item.flag}`)}
                  className="h-3.5 rounded-full"
                  alt="image"
                />
              </div>
            </div>
          </div>
        </TableCell>
        <TableCell className="min-w-56 text-secondary-foreground font-normal">
          {item.device}
          <br />
          {item.datetime}
        </TableCell>
        <TableCell className="pr-7.5! min-w-16 text-end">
          <Button 
            variant="ghost" 
            mode="icon"
            onClick={() => handleRevoke(item.id, item.isCurrent)}
            disabled={item.isCurrent}
          >
            <LogOut size={16} />
          </Button>
        </TableCell>
      </TableRow>
    );
  };

  if (loading) {
    return (
      <Card className="min-w-full">
        <CardHeader>
          <CardTitle>{t('account.security.overview.trustedDevices.title')}</CardTitle>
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
        <CardTitle>{t('account.security.overview.trustedDevices.title')}</CardTitle>
        <DropdownMenu2
          trigger={
            <Button variant="ghost" mode="icon">
              <EllipsisVertical />
            </Button>
          }
        />
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto p-0">
        <div className="kt-scrollable-auto">
          <Table className="align-middle text-secondary-foreground font-medium text-sm">
            <TableBody>
              {items.map((item, index) => {
                return renderItem(item, index);
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
      <CardFooter className="justify-center">
        <Button mode="link" underlined="dashed" asChild>
          <Link href="/account/security/device-management">
            {t('account.security.overview.trustedDevices.manageLink')}
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
};

export { TrustedDevices, type ITrustedDevicesItem, type ITrustedDevicesItems };
