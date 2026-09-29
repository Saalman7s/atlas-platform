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

interface Post {
  id: string;
  title: string;
  status: string;
  scheduled_at: string | null;
  published_at: string | null;
  created_at: string;
}

interface PostsListProps {
  posts: Post[];
}

export function PostsList({ posts }: PostsListProps) {
  const { t } = useTranslation();
  const postStatusLabels: Record<string, string> = {
    DRAFT: t('admin.workspaceDetail.postsList.status.draft'),
    SCHEDULED: t('admin.workspaceDetail.postsList.status.scheduled'),
    PUBLISHING: t('admin.workspaceDetail.postsList.status.publishing'),
    PUBLISHED: t('admin.workspaceDetail.postsList.status.published'),
    FAILED: t('admin.workspaceDetail.postsList.status.failed'),
    CANCELLED: t('admin.workspaceDetail.postsList.status.cancelled'),
    PAUSED: t('admin.workspaceDetail.postsList.status.paused'),
  };
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle>{t('admin.workspaceDetail.postsList.title')}</CardTitle>
        <Badge variant="secondary">{t('admin.workspaceDetail.postsList.postCount', { count: posts.length })}</Badge>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('admin.workspaceDetail.postsList.postTitle')}</TableHead>
              <TableHead>{t('admin.dashboard.table.status')}</TableHead>
              <TableHead>{t('admin.userDetail.activityTab.date')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-muted-foreground py-6">
                  {t('admin.workspaceDetail.postsList.noPosts')}
                </TableCell>
              </TableRow>
            ) : (
              posts.map((post) => (
                <TableRow key={post.id}>
                  <TableCell className="font-medium">
                    {post.title || t('admin.workspaceDetail.postsList.noTitle')}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        post.status === 'PUBLISHED'
                          ? 'success'
                          : post.status === 'SCHEDULED'
                            ? 'info'
                            : 'outline'
                      }
                    >
                      {postStatusLabels[post.status] || post.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {post.published_at
                      ? formatDate(post.published_at)
                      : post.scheduled_at
                        ? formatDate(post.scheduled_at)
                        : formatDate(post.created_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
