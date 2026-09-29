'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { useRouter } from 'next/navigation';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardHeading, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft } from 'lucide-react';
import { RiErrorWarningFill } from '@remixicon/react';
import { formatDate } from '@/lib/helpers';

interface Channel {
  id: string;
  channel_name: string;
  channel_username: string | null;
  platform: string;
  status: string;
  is_active: boolean;
  connected_at: string;
  last_sync_at: string | null;
  logo_url: string | null;
}

const statusVariants: Record<string, 'secondary' | 'success' | 'destructive' | 'outline'> = {
  active: 'success',
  inactive: 'secondary',
  error: 'destructive',
};

export function ChannelDetailContent({
  workspaceId,
  channelId,
}: {
  workspaceId: string;
  channelId: string;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [channel, setChannel] = useState<Channel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchChannel = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.get<Channel>(
          `/api/v1/workspaces/${workspaceId}/channels/${channelId}`
        );
        setChannel(res.data);
      } catch (err: any) {
        console.error('Error fetching channel:', err);
        setError(t('admin.workspaceDetail.channelDetail.fetchError'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchChannel();
  }, [workspaceId, channelId, t]);

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (error || !channel) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{error || t('admin.workspaceDetail.channelDetail.notFound')}</AlertTitle>
      </Alert>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Button
          mode="icon"
          variant="ghost"
          onClick={() => router.push(`/admin/workspaces/${workspaceId}/channels`)}
        >
          <ArrowLeft className="size-4" />
        </Button>
        <h1 className="text-2xl font-bold">{t('admin.workspaceDetail.channelDetail.title')}</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* اطلاعات اصلی */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardHeading>{t('admin.workspaceDetail.channelDetail.channelInfo')}</CardHeading>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  {channel.logo_url && (
                    <img
                      src={channel.logo_url}
                      alt={channel.channel_name}
                      className="size-16 rounded-full"
                    />
                  )}
                  <div>
                    <h2 className="text-xl font-bold">{channel.channel_name}</h2>
                    {channel.channel_username && (
                      <p className="text-muted-foreground">@{channel.channel_username}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="text-sm text-muted-foreground">{t('admin.workspaceDetail.channelsList.platform')}</label>
                    <p className="font-medium">{channel.platform}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">{t('admin.dashboard.table.status')}</label>
                    <div>
                      <Badge variant={statusVariants[channel.status] || 'secondary'}>
                        {channel.is_active ? t('admin.dashboard.active') : t('admin.dashboard.inactive')}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* اطلاعات جانبی */}
        <div>
          <Card>
            <CardHeader>
              <CardHeading>{t('admin.workspaceDetail.channelDetail.connectionInfo')}</CardHeading>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <label className="text-sm text-muted-foreground">
                    {t('channels.editPage.connectedDate')}
                  </label>
                  <p className="text-sm">{formatDate(channel.connected_at)}</p>
                </div>
                {channel.last_sync_at && (
                  <div>
                    <label className="text-sm text-muted-foreground">
                      {t('channels.editPage.lastSync')}
                    </label>
                    <p className="text-sm">{formatDate(channel.last_sync_at)}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
