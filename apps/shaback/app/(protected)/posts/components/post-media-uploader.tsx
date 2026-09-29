'use client';

import { CheckCircle2, Lock, UploadCloud, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { UploadLimits } from '@/hooks/use-upload-limits';
import { getMediaKind, type MediaItem } from './post-form-shared';

export interface PostMediaUploaderProps {
  mediaItems: MediaItem[];
  mediaTypes: Record<string, { maxSize: number; label: string }>;
  uploadLimits: UploadLimits | null;
  formatSize: (bytes: number) => string;
  cannotEditMedia?: boolean;
  mediaInputRef: React.RefObject<HTMLInputElement | null>;
  onFilesSelected: (files: FileList | null) => void;
  onRemoveMedia: (id: string) => void;
}

export function PostMediaUploader({
  mediaItems,
  mediaTypes,
  uploadLimits,
  formatSize,
  cannotEditMedia,
  mediaInputRef,
  onFilesSelected,
  onRemoveMedia,
}: PostMediaUploaderProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          رسانه
          {cannotEditMedia && (
            <Badge variant="secondary" className="flex gap-1">
              <Lock className="size-3" />
              محدود
            </Badge>
          )}
        </CardTitle>
        <CardDescription>{t('posts.mediaUploaderDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {cannotEditMedia ? (
          <div className="rounded-lg bg-muted p-4">
            <p className="text-sm text-muted-foreground">
              برخی کانال‌های انتخاب شده امکان تغییر رسانه را ندارند.
            </p>
          </div>
        ) : (
          <>
            <input
              ref={mediaInputRef}
              type="file"
              accept={Object.keys(mediaTypes).join(',')}
              multiple
              className="hidden"
              onChange={(event) => onFilesSelected(event.target.files)}
            />
            {mediaItems.length === 0 ? (
              <button
                type="button"
                onClick={() => mediaInputRef.current?.click()}
                className="w-full rounded-xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-accent/30 transition-colors p-8 flex flex-col items-center gap-3 cursor-pointer"
              >
                <UploadCloud className="size-10 text-muted-foreground/60" />
                <div className="text-sm text-muted-foreground">
                  کلیک کنید یا فایل را اینجا رها کنید
                </div>
                {uploadLimits && (
                  <div className="text-xs text-muted-foreground/60">
                    حداکثر حجم هر فایل: {formatSize(uploadLimits.max_file_size)}
                    <br />
                    حداکثر مجموع: {formatSize(uploadLimits.max_total_upload_per_post)}
                    {uploadLimits.plan_tier === 'free' && ' (پلن رایگان)'}
                  </div>
                )}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  {mediaItems.map((item) => (
                    <div
                      key={item.id}
                      className="relative rounded-xl border border-border overflow-hidden bg-muted/20"
                    >
                      {item.file.size > 0 && getMediaKind(item.file.type) === 'image' && (
                        <img src={item.preview} alt="media" className="w-full h-32 object-cover" />
                      )}
                      {item.file.size > 0 && getMediaKind(item.file.type) === 'video' && (
                        <video className="w-full h-32 object-cover" src={item.preview} />
                      )}
                      {item.file.size > 0 && getMediaKind(item.file.type) === 'audio' && (
                        <div className="h-16 flex items-center px-3">
                          <audio className="w-full" controls src={item.preview} />
                        </div>
                      )}
                      {item.file.size > 0 &&
                        ['archive', 'document', 'file'].includes(getMediaKind(item.file.type)) && (
                          <div className="h-16 flex items-center px-3 text-xs text-muted-foreground">
                            <span className="truncate">{item.file.name}</span>
                            <span className="ms-auto shrink-0">
                              {Math.ceil(item.file.size / 1024)} KB
                            </span>
                          </div>
                        )}
                      {item.file.size === 0 && (
                        <img src={item.preview} alt="media" className="w-full h-32 object-cover" />
                      )}
                      <div className="p-2 space-y-1">
                        <div className="flex items-center gap-2">
                          <Progress value={item.progress} className="h-1 flex-1" />
                          {item.status === 'uploaded' && (
                            <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-muted-foreground truncate">
                            {item.file.name || item.url.split('/').pop()}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveMedia(item.id)}
                            className="text-muted-foreground hover:text-destructive p-0.5"
                          >
                            <X className="size-3.5" />
                          </button>
                        </div>
                        {item.status === 'error' && item.error && (
                          <p className="text-[10px] text-destructive">{item.error}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => mediaInputRef.current?.click()}
                >
                  <UploadCloud className="size-4" />
                  افزودن فایل دیگر
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
