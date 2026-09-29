'use client';

import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import { Users, MessageSquare, FileText } from 'lucide-react';

interface StatsCardsProps {
  stats: {
    members_count: number;
    channels_count: number;
    posts_count: number;
  } | null;
}

export function StatsCards({ stats }: StatsCardsProps) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">{t('admin.workspaceDetail.nav.members')}</p>
              <p className="text-2xl font-bold mt-1">{stats?.members_count || 0}</p>
            </div>
            <div className="p-3 rounded-xl bg-blue-500">
              <Users className="size-6 text-white" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">{t('admin.workspaceDetail.nav.channels')}</p>
              <p className="text-2xl font-bold mt-1">{stats?.channels_count || 0}</p>
            </div>
            <div className="p-3 rounded-xl bg-green-500">
              <MessageSquare className="size-6 text-white" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">{t('admin.workspaceDetail.nav.posts')}</p>
              <p className="text-2xl font-bold mt-1">{stats?.posts_count || 0}</p>
            </div>
            <div className="p-3 rounded-xl bg-purple-500">
              <FileText className="size-6 text-white" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
