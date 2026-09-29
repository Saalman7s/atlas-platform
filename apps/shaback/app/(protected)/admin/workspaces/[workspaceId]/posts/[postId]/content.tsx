'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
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

interface Post {
  id: string;
  title: string;
  content: string;
  status: string;
  scheduled_at: string | null;
  published_at: string | null;
  created_at: string;
  created_by: {
    id: string;
    phone: string;
    full_name: string | null;
  };
  post_channels: Array<{
    id: string;
    channel_id: string;
    channel: {
      channel_name: string;
      platform: string;
    };
    status: string;
    published_at: string | null;
    error_message: string | null;
    platform_post_id: string | null;
  }>;
}

function getStatusLabels(t: TFunction): Record<string, string> {
  return {
    draft: t('admin.workspaceDetail.postsList.status.draft'),
    scheduled: t('admin.workspaceDetail.postsList.status.scheduled'),
    published: t('admin.workspaceDetail.postsList.status.published'),
    failed: t('admin.workspaceDetail.postsList.status.failed'),
    publishing: t('admin.workspaceDetail.postDetail.publishingStatus'),
  };
}

const statusVariants: Record<string, 'secondary' | 'success' | 'destructive' | 'outline'> = {
  draft: 'secondary',
  scheduled: 'outline',
  published: 'success',
  failed: 'destructive',
  publishing: 'outline',
};

export function PostDetailContent({
  workspaceId,
  postId,
}: {
  workspaceId: string;
  postId: string;
}) {
  const { t } = useTranslation();
  const statusLabels = getStatusLabels(t);
  const router = useRouter();
  const [post, setPost] = useState<Post | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPost = async () => {
      setIsLoading(true);
      setError(null);
      try {
       const res = await api.get<Post>(
          `/api/v1/admin/workspaces/${workspaceId}/posts/${postId}`
       );
       setPost(res.data);
      } catch (err: any) {
        console.error('Error fetching post:', err);
        setError(t('admin.workspaceDetail.postDetail.fetchError'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchPost();
  }, [workspaceId, postId, t]);

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (error || !post) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{error || t('admin.workspaceDetail.postDetail.notFound')}</AlertTitle>
      </Alert>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Button
          mode="icon"
          variant="ghost"
          onClick={() => router.push(`/admin/workspaces/${workspaceId}/posts`)}
        >
          <ArrowLeft className="size-4" />
        </Button>
        <h1 className="text-2xl font-bold">{t('admin.workspaceDetail.postDetail.title')}</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* اطلاعات اصلی */}
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardHeader>
              <CardHeading>{t('admin.workspaceDetail.postDetail.postInfo')}</CardHeading>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-muted-foreground">{t('admin.workspaceDetail.postsContent.postTitle')}</label>
                  <p className="font-medium">{post.title}</p>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">{t('admin.workspaceDetail.postDetail.content')}</label>
                  <p className="whitespace-pre-wrap">{post.content}</p>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">{t('admin.dashboard.table.status')}</label>
                  <div>
                    <Badge variant={statusVariants[post.status] || 'secondary'}>
                      {statusLabels[post.status] || post.status}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* کانال‌های انتشار */}
          <Card>
            <CardHeader>
              <CardHeading>{t('admin.workspaceDetail.postDetail.publishChannels')}</CardHeading>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {post.post_channels.map((pc) => (
                  <div
                    key={pc.id}
                    className="flex items-center justify-between p-3 border rounded"
                  >
                    <div className="flex-1">
                      <p className="font-medium">
                        {pc.channel?.channel_name || t('admin.workspaceDetail.postDetail.deletedChannel')}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {pc.channel?.platform || '—'}
                      </p>
                      {pc.error_message && (
                        <p className="text-sm text-destructive mt-1">
                          {pc.error_message}
                        </p>
                      )}
                    </div>
                    <div className="text-left">
                      <Badge variant={statusVariants[pc.status] || 'secondary'}>
                        {statusLabels[pc.status] || pc.status}
                      </Badge>
                      {pc.published_at && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDate(pc.published_at)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* اطلاعات جانبی */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardHeading>{t('admin.workspaceDetail.postsContent.scheduling')}</CardHeading>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {post.scheduled_at && (
                  <div>
                    <label className="text-sm text-muted-foreground">
                      {t('admin.workspaceDetail.postDetail.scheduledFor')}
                    </label>
                    <p className="text-sm">{formatDate(post.scheduled_at)}</p>
                  </div>
                )}
                {post.published_at && (
                  <div>
                    <label className="text-sm text-muted-foreground">
                      {t('admin.workspaceDetail.postsContent.publishDate')}
                    </label>
                    <p className="text-sm">{formatDate(post.published_at)}</p>
                  </div>
                )}
                <div>
                  <label className="text-sm text-muted-foreground">
                    {t('admin.workspaces.table.createdAt')}
                  </label>
                  <p className="text-sm">{formatDate(post.created_at)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardHeading>{t('admin.workspaceDetail.postDetail.creator')}</CardHeading>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="font-medium">
                  {post.created_by?.full_name || t('admin.users.table.noName')}
                </p>
                <p className="text-sm text-muted-foreground">
                  {post.created_by?.phone || '—'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
