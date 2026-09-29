'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PostPreviewCard, type PostPreviewCardProps } from './post-preview-card';
import { fetchSignaturePreview } from '@/app/(protected)/features/channel-groups/components/use-channel-groups';

export interface PostPreviewPanelProps extends PostPreviewCardProps {
  workspaceId: string | null;
  isCaption: boolean;
}

/** Wraps PostPreviewCard with the resolved channel-group signature (F3) —
 * a footer only materialising after publishing would be a surprise in
 * outbound content, so this shows exactly what the backend would actually
 * append (same endpoint the settings editor previews against; see
 * backend/app/services/posts/signature_service.py). Resolved for one
 * selected channel at a time since the signature is channel-specific
 * (cross-platform links skip the channel being previewed, invite/comments
 * links are per-channel) — a picker appears when more than one is selected. */
export function PostPreviewPanel({
  workspaceId,
  isCaption,
  content,
  channels,
  ...cardProps
}: PostPreviewPanelProps) {
  const { t } = useTranslation();
  const [previewChannelId, setPreviewChannelId] = useState('');
  const [previewContent, setPreviewContent] = useState(content);
  const [signatureOverflow, setSignatureOverflow] = useState(false);

  useEffect(() => {
    if (channels.length === 0) {
      setPreviewChannelId('');
      return;
    }
    setPreviewChannelId((current) =>
      channels.some((ch) => ch.id === current) ? current : channels[0].id,
    );
  }, [channels]);

  useEffect(() => {
    if (!workspaceId || !previewChannelId) {
      setPreviewContent(content);
      setSignatureOverflow(false);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const result = await fetchSignaturePreview(workspaceId, previewChannelId, {
          content,
          isCaption,
        });
        if (cancelled) return;
        setPreviewContent(result.combined_html);
        setSignatureOverflow(Boolean(result.signature_html) && !result.fits);
      } catch {
        if (!cancelled) {
          setPreviewContent(content);
          setSignatureOverflow(false);
        }
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [workspaceId, previewChannelId, content, isCaption]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle>{t('posts.preview.title')}</CardTitle>
            <CardDescription>{t('posts.preview.description')}</CardDescription>
          </div>
          {channels.length > 1 && (
            <Select value={previewChannelId} onValueChange={setPreviewChannelId}>
              <SelectTrigger className="h-8 max-w-36 text-xs">
                <SelectValue placeholder={t('posts.preview.channelLabel')} />
              </SelectTrigger>
              <SelectContent>
                {channels.map((ch) => (
                  <SelectItem key={ch.id} value={ch.id}>
                    {ch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </CardHeader>
      <CardContent className="grid gap-2">
        <PostPreviewCard {...cardProps} content={previewContent} channels={channels} />
        {signatureOverflow && (
          <p className="text-xs text-destructive">{t('posts.preview.signatureOverflow')}</p>
        )}
      </CardContent>
    </Card>
  );
}
