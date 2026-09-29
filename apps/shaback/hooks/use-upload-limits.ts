'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/axios';
import { useWorkspaceStore } from '@/store/workspaceStore';

export interface UploadLimits {
  max_file_size: number;
  max_total_upload_per_post: number;
  max_avatar_size: number;
  max_logo_size: number;
  max_channel_image_size: number;
  plan_name: string;
  plan_tier: string;
}

export const useUploadLimits = () => {
  const { activeWorkspaceId } = useWorkspaceStore();
  const [limits, setLimits] = useState<UploadLimits | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeWorkspaceId) {
      setLimits(null);
      return;
    }

    const fetchLimits = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const { data } = await api.get<UploadLimits>(
          `/api/v1/workspaces/${activeWorkspaceId}/posts/media/upload-limits`
        );
        setLimits(data);
      } catch (err: any) {
        setError(err?.response?.data?.detail || 'خطا در دریافت محدودیت‌های آپلود');
        // مقادیر پیش‌فرض در صورت خطا
        setLimits({
          max_file_size: 10 * 1024 * 1024,
          max_total_upload_per_post: 50 * 1024 * 1024,
          max_avatar_size: 2 * 1024 * 1024,
          max_logo_size: 5 * 1024 * 1024,
          max_channel_image_size: 5 * 1024 * 1024,
          plan_name: 'رایگان',
          plan_tier: 'free',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchLimits();
  }, [activeWorkspaceId]);

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) {
      return `${bytes} بایت`;
    } else if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} کیلوبایت`;
    } else if (bytes < 1024 * 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(1)} مگابایت`;
    } else {
      return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} گیگابایت`;
    }
  };

  const validateFileSize = (
    fileSize: number,
    maxSize: number,
    fileType: string = 'فایل'
  ): { isValid: boolean; error?: string } => {
    if (fileSize > maxSize) {
      return {
        isValid: false,
        error: `حجم ${fileType} (${formatSize(fileSize)}) بیشتر از حد مجاز پلن شما (${formatSize(maxSize)}) است. برای آپلود فایل‌های بزرگ‌تر، پلن خود را ارتقا دهید.`,
      };
    }
    return { isValid: true };
  };

  const validateTotalSize = (
    filesSizes: number[]
  ): { isValid: boolean; error?: string } => {
    if (!limits) {
      return { isValid: true };
    }

    const totalSize = filesSizes.reduce((sum, size) => sum + size, 0);
    if (totalSize > limits.max_total_upload_per_post) {
      return {
        isValid: false,
        error: `مجموع حجم فایل‌ها (${formatSize(totalSize)}) بیشتر از حد مجاز پلن شما (${formatSize(limits.max_total_upload_per_post)}) است. برای آپلود فایل‌های بیشتر، پلن خود را ارتقا دهید.`,
      };
    }
    return { isValid: true };
  };

  return {
    limits,
    isLoading,
    error,
    formatSize,
    validateFileSize,
    validateTotalSize,
  };
};
