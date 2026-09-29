'use client';

import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ContentLoader } from '@/components/common/content-loader';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { ChannelGroup } from './use-channel-groups';

export interface ChannelGroupsListCardProps {
  groups: ChannelGroup[];
  isLoading: boolean;
  onRename: (group: ChannelGroup) => void;
  onAssignChannels: (group: ChannelGroup) => void;
  onEditBaseHashtags: (group: ChannelGroup) => void;
  onEditSignature: (group: ChannelGroup) => void;
  onDelete: (groupId: string) => void;
}

export function ChannelGroupsListCard({
  groups,
  isLoading,
  onRename,
  onAssignChannels,
  onEditBaseHashtags,
  onEditSignature,
  onDelete,
}: ChannelGroupsListCardProps) {
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <div className="space-y-1">
          <CardTitle>{t('channelGroups.list.title')}</CardTitle>
          <CardDescription>{t('channelGroups.list.description')}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <ContentLoader className="h-40" />
        ) : groups.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            {t('channelGroups.empty')}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('channelGroups.list.name')}</TableHead>
                <TableHead>{t('channelGroups.list.channels')}</TableHead>
                <TableHead>{t('channelGroups.list.baseHashtags')}</TableHead>
                <TableHead className="text-left rtl:text-right">
                  {t('channelGroups.list.actions')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {groups.map((group) => (
                <TableRow key={group.id}>
                  <TableCell className="font-medium">{group.name}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      {group.channels.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          {t('channelGroups.noChannels')}
                        </span>
                      ) : (
                        group.channels.map((channel) => (
                          <Badge key={channel.id} variant="secondary" appearance="light">
                            {channel.channel_name}
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      {group.base_hashtags.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          {t('channelGroups.baseHashtags.empty')}
                        </span>
                      ) : (
                        group.base_hashtags.map((tag) => (
                          <Badge key={tag} variant="info" appearance="light">
                            #{tag}
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => onRename(group)}>
                      {t('channelGroups.rename.action')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => onAssignChannels(group)}>
                      {t('channelGroups.assign.action')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => onEditBaseHashtags(group)}>
                      {t('channelGroups.baseHashtags.action')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => onEditSignature(group)}>
                      {t('channelGroups.signature.action')}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="ghost">
                          {t('channelGroups.delete.action')}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t('channelGroups.delete.title')}</AlertDialogTitle>
                          <AlertDialogDescription>
                            {t('channelGroups.delete.description')}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t('channelGroups.cancel')}</AlertDialogCancel>
                          <AlertDialogAction
                            variant="destructive"
                            onClick={() => onDelete(group.id)}
                          >
                            {t('channelGroups.delete.action')}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
