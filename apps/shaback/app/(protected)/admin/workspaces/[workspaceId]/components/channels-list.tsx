'use client';

import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate } from '@/lib/helpers';

interface Channel {
  id: string;
  name: string;
  platform: string;
  is_active: boolean;
  created_at: string;
}

interface ChannelsListProps {
  channels: Channel[];
}

export function ChannelsList({ channels }: ChannelsListProps) {
  const { t } = useTranslation();
  const platformLabels: Record<string, string> = {
    EITAA: t('channels.shared.platforms.eitaa'),
    RUBIKA: t('channels.shared.platforms.rubika'),
    BALE: t('channels.shared.platforms.bale'),
    GAP: t('channels.shared.platforms.gap'),
    IGAP: t('channels.shared.platforms.igap'),
    SOROUSH: t('channels.shared.platforms.soroush'),
    TELEGRAM: t('channels.shared.platforms.telegram'),
  };
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle>{t('admin.workspaceDetail.channelsList.title')}</CardTitle>
        <Badge variant="secondary">{t('admin.workspaceDetail.channelsList.channelCount', { count: channels.length })}</Badge>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('admin.workspaceDetail.channelsList.channelName')}</TableHead>
              <TableHead>{t('admin.workspaceDetail.channelsList.platform')}</TableHead>
              <TableHead>{t('admin.dashboard.table.status')}</TableHead>
              <TableHead>{t('admin.workspaceDetail.channelsList.connectedAt')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {channels.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                  {t('admin.workspaceDetail.channelsList.noChannels')}
                </TableCell>
              </TableRow>
            ) : (
              channels.slice(0, 5).map((channel) => (
                <TableRow key={channel.id}>
                  <TableCell className="font-medium">{channel.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {platformLabels[channel.platform] || channel.platform}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={channel.is_active ? 'success' : 'secondary'}>
                      {channel.is_active ? t('admin.dashboard.active') : t('admin.dashboard.inactive')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(channel.created_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {channels.length > 5 && (
          <div className="p-4 border-t">
            <p className="text-sm text-muted-foreground text-center">
              {t('admin.workspaceDetail.channelsList.moreChannels', { count: channels.length - 5 })}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
