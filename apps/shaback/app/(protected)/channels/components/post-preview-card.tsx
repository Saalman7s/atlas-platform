import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { sanitizeHtml } from '@/components/common/sanitize-html';
import type { PostDetailResponse } from '@/types';
import { formatDateTime, getPostPreviewImage } from './channels-content-shared';

interface PostPreviewCardProps {
  post: PostDetailResponse;
}

export function PostPreviewCard({ post }: PostPreviewCardProps) {
  const { t } = useTranslation();
  const postStatusLabel: Record<string, string> = {
    draft: t('channels.postPreview.status.draft'),
    scheduled: t('channels.postPreview.status.scheduled'),
    publishing: t('channels.postPreview.status.publishing'),
    published: t('channels.postPreview.status.published'),
    failed: t('channels.postPreview.status.failed'),
    cancelled: t('channels.postPreview.status.cancelled'),
    paused: t('channels.postPreview.status.paused'),
  };
  const image = getPostPreviewImage(post);
  const fullContent = post.title
    ? `<b>${post.title}</b><br>${post.content || ''}`
    : post.content || '';
  const plainText = fullContent
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
  const sanitizedContent = sanitizeHtml(fullContent);

  return (
    <Card
      key={post.id}
      className="mb-4 me-4 w-[200px] shrink-0 overflow-hidden rounded-xl border-0 shadow-sm shadow-black/8"
    >
      {/* پیش‌نمایش سبز — همان الگوی CardPost */}
      <div className="relative h-28 overflow-hidden bg-[#6ba587]">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url('/media/ui/social-background.png')`,
            backgroundRepeat: 'repeat',
            opacity: 0.2,
          }}
        />
        {image ? (
          <div className="absolute inset-0 flex items-center justify-center p-2">
            <div className="relative w-full overflow-hidden rounded-xl rounded-tl-sm bg-white shadow-lg">
              <img src={image} alt="post" className="h-16 w-full object-cover" />
              {sanitizedContent && (
                <div className="border-t border-slate-50 px-2 py-1">
                  <div
                    className="line-clamp-2 text-[9px] leading-relaxed text-foreground/80 [&_b]:font-bold [&_br]:block"
                    dangerouslySetInnerHTML={{ __html: sanitizedContent }}
                  />
                </div>
              )}
              <div className="absolute -bottom-1 -right-1.5 h-3 w-3 rounded-full border-b border-r border-slate-100 bg-white" />
            </div>
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-2.5">
            <div className="relative w-full rounded-xl rounded-tl-sm bg-white px-2 py-2 shadow">
              <p className="line-clamp-4 break-words text-[9px] leading-relaxed text-foreground/80 whitespace-pre-line">
                {plainText || t('channels.postPreview.noText')}
              </p>
              <div className="absolute -bottom-1 -right-1.5 h-3 w-3 rounded-full border-b border-r border-slate-100 bg-white" />
            </div>
          </div>
        )}
      </div>
      <div className="space-y-1.5 p-3">
        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
          <span>{formatDateTime(post.created_at)}</span>
          <Badge variant="outline" className="text-[9px]">
            {postStatusLabel[post.status] ?? post.status}
          </Badge>
        </div>
      </div>
    </Card>
  );
}
