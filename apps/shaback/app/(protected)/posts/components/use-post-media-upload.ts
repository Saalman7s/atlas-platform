import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-handler';
import { appToast } from '@/components/common/app-toast';
import type { UploadLimits } from '@/hooks/use-upload-limits';
import { resolveMaxSize, type MediaItem } from './post-form-shared';

export interface UsePostMediaUploadArgs {
  activeWorkspaceId: string | null | undefined;
  mediaItems: MediaItem[];
  setMediaItems: React.Dispatch<React.SetStateAction<MediaItem[]>>;
  mediaTypes: Record<string, { maxSize: number; label: string }>;
  mediaInputRef: React.RefObject<HTMLInputElement | null>;
  uploadLimits: UploadLimits | null;
  validateFileSize: (size: number, maxSize: number, label: string) => { isValid: boolean; error?: string };
  validateTotalSize: (sizes: number[]) => { isValid: boolean; error?: string };
}

export function usePostMediaUpload({
  activeWorkspaceId,
  mediaItems,
  setMediaItems,
  mediaTypes,
  mediaInputRef,
  uploadLimits,
  validateFileSize,
  validateTotalSize,
}: UsePostMediaUploadArgs) {
  const { t } = useTranslation();
  const uploadFile = useCallback(
    async (item: MediaItem) => {
      if (!activeWorkspaceId) return;
      setMediaItems((prev) =>
        prev.map((media) =>
          media.id === item.id
            ? { ...media, status: 'uploading', progress: 5 }
            : media,
        ),
      );
      try {
        const { data } = await api.post<{
          key: string;
          upload_url: string;
          public_url: string;
          headers?: Record<string, string>;
        }>(`/api/v1/workspaces/${activeWorkspaceId}/posts/media/presign`, {
          filename: item.file.name,
          content_type: item.file.type,
          size: item.file.size,
        });
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('PUT', data.upload_url, true);
          if (data.headers) {
            Object.entries(data.headers).forEach(([key, value]) => {
              xhr.setRequestHeader(key, value);
            });
          }
          xhr.upload.onprogress = (event) => {
            if (!event.lengthComputable) return;
            const progress = Math.round((event.loaded / event.total) * 100);
            setMediaItems((prev) =>
              prev.map((media) =>
                media.id === item.id ? { ...media, progress } : media,
              ),
            );
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) resolve();
            else reject(new Error('Upload failed'));
          };
          xhr.onerror = () => reject(new Error('Upload failed'));
          xhr.send(item.file);
        });
        setMediaItems((prev) =>
          prev.map((media) =>
            media.id === item.id
              ? { ...media, status: 'uploaded', url: data.public_url, progress: 100 }
              : media,
          ),
        );
      } catch (err: any) {
        const message = getErrorMessage(err, t('posts.mediaUpload.uploadFailed'));
        setMediaItems((prev) =>
          prev.map((media) =>
            media.id === item.id
              ? { ...media, status: 'error', error: message }
              : media,
          ),
        );
        appToast.error(message);
      }
    },
    [activeWorkspaceId, setMediaItems, t],
  );

  const handleMediaFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!uploadLimits) {
      appToast.error(t('posts.mediaUpload.loadingLimits'));
      return;
    }

    const fileArray = Array.from(files);
    const newItems: MediaItem[] = [];
    const existingSizes = mediaItems
      .filter((item) => item.status === 'uploaded' || item.status === 'uploading')
      .map((item) => item.file.size);

    fileArray.forEach((file) => {
      if (!mediaTypes[file.type]) {
        appToast.error(t('posts.mediaUpload.unsupportedFormat'));
        return;
      }

      const mediaTypeMaxSize = resolveMaxSize(file.type, mediaTypes);
      const effectiveMaxSize = Math.min(mediaTypeMaxSize, uploadLimits.max_file_size);

      const fileSizeValidation = validateFileSize(
        file.size,
        effectiveMaxSize,
        t('posts.mediaUpload.fileLabel'),
      );
      if (!fileSizeValidation.isValid) {
        appToast.error(fileSizeValidation.error || t('posts.mediaUpload.fileTooLarge'));
        return;
      }

      const preview = URL.createObjectURL(file);
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${file.name}-${Date.now()}`;
      newItems.push({ id, file, preview, status: 'pending', url: '', progress: 0 });
    });

    const allSizes = [...existingSizes, ...newItems.map((item) => item.file.size)];
    const totalValidation = validateTotalSize(allSizes);
    if (!totalValidation.isValid) {
      appToast.error(totalValidation.error || t('posts.mediaUpload.totalTooLarge'));
      return;
    }

    if (newItems.length === 0) return;
    setMediaItems((prev) => [...prev, ...newItems]);
    newItems.forEach((item) => uploadFile(item));
    if (mediaInputRef.current) mediaInputRef.current.value = '';
  };

  const handleRemoveMedia = (id: string) => {
    setMediaItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.preview?.startsWith('blob:')) URL.revokeObjectURL(target.preview);
      return prev.filter((item) => item.id !== id);
    });
  };

  return { handleMediaFiles, handleRemoveMedia };
}
