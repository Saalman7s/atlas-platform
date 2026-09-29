import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { useAuthStore } from '@/store/authStore';
import type { Channel, PostDetailResponse } from '@/types';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-handler';
import { toAbsoluteUrl } from '@/lib/helpers';
import { appToast } from '@/components/common/app-toast';
import {
  combineDateAndTimeToIso,
  formatDateToYmd,
  formatTimeToHm,
  splitIsoToLocalDateTime,
} from '@/lib/date-time';
import { useUploadLimits } from '@/hooks/use-upload-limits';
import {
  platformCapabilities,
  getMediaKind,
  normalizeHashtags,
  buildPostContent,
  DEFAULT_MEDIA_TYPES,
  type CategoryOption,
  type MediaItem,
} from './post-form-shared';
import { usePostMediaUpload } from './use-post-media-upload';
import type { PostFormProps } from './post-form';

export type PublishMode = 'draft' | 'publish' | 'schedule';

const buildPostFormSchema = (t: TFunction) =>
  z.object({
    title: z
      .string()
      .max(120, { message: t('posts.form.validation.titleMaxLength') })
      .optional(),
    content: z
      .string()
      .min(1, { message: t('posts.form.validation.contentRequired') })
      .max(10000, { message: t('posts.form.validation.contentMaxLength') }),
    categoryId: z.string().optional(),
    hashtags: z.string().optional(),
    channelIds: z
      .array(z.string())
      .min(1, { message: t('posts.form.validation.atLeastOneChannel') }),
  });

export type PostFormSchemaType = z.infer<ReturnType<typeof buildPostFormSchema>>;

export function usePostForm({ variant, postId, preSelectedChannelId, preSelectedDate }: PostFormProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);
  const currentUser = useAuthStore((state) => state.user);

  const [loadingPost, setLoadingPost] = useState(variant === 'edit');
  const [post, setPost] = useState<PostDetailResponse | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [channelOptions, setChannelOptions] = useState<
    Record<string, { pin: boolean; view_to_delete?: number | null }>
  >({});
  const [mediaTypes, setMediaTypes] = useState<
    Record<string, { maxSize: number; label: string }>
  >(DEFAULT_MEDIA_TYPES);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publishMode, setPublishMode] = useState<'now' | 'schedule'>(
    preSelectedDate ? 'schedule' : 'now',
  );
  const [submittingMode, setSubmittingMode] = useState<PublishMode | null>(null);
  const [scheduleDate, setScheduleDate] = useState(() => preSelectedDate ?? formatDateToYmd(new Date()));
  const [scheduleTime, setScheduleTime] = useState(() => formatTimeToHm(new Date()));

  const mediaInputRef = useRef<HTMLInputElement>(null);
  // جلوگیری از ساخت پیش‌نویس تکراری در autosave — برای edit از ابتدا مقداردهی می‌شود
  const draftIdRef = useRef<string | null>(postId ?? null);

  const { limits: uploadLimits, validateFileSize, validateTotalSize, formatSize } = useUploadLimits();

  const authorAvatar =
    currentUser?.avatar_url || toAbsoluteUrl('/media/avatars/300-6.png');
  const authorName =
    currentUser?.full_name ||
    currentUser?.first_name ||
    currentUser?.phone ||
    t('posts.defaultAuthorName');

  const form = useForm<PostFormSchemaType>({
    resolver: zodResolver(buildPostFormSchema(t)),
    defaultValues: {
      title: '',
      content: '',
      categoryId: 'none',
      hashtags: '',
      channelIds: [],
    },
  });

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  // بارگذاری پست موجود فقط در حالت ویرایش — به‌عنوان تابع جدا تا بعد از اکشن‌هایی مثل
  // حذف کانال (post-channel-selector.tsx) بتوان دوباره صدا زد و وضعیت را رفرش کرد.
  const fetchPost = useCallback(async () => {
    if (variant !== 'edit' || !postId || !activeWorkspaceId) return;
    try {
      setLoadingPost(true);
      const response = await api.get<PostDetailResponse>(
        `/api/v1/workspaces/${activeWorkspaceId}/posts/${postId}`,
      );
      if (response.data) {
        setPost(response.data);
        const hashtags = response.data.hashtags?.map((h) => h.tag).join('، ') ?? '';
        form.reset({
          title: response.data.title || '',
          content: response.data.content || '',
          categoryId: response.data.categories?.[0]?.id || 'none',
          hashtags,
          channelIds: response.data.post_channels?.map((pc) => pc.channel_id) || [],
        });
        const options: Record<string, { pin: boolean; view_to_delete?: number | null }> = {};
        response.data.post_channels?.forEach((pc) => {
          options[pc.channel_id] = { pin: pc.pin, view_to_delete: pc.view_to_delete };
        });
        setChannelOptions(options);
        if (response.data.media_urls && response.data.media_urls.length > 0) {
          const items: MediaItem[] = response.data.media_urls.map((url, idx) => ({
            id: `existing-${idx}`,
            file: new File([], ''),
            preview: url,
            status: 'uploaded' as const,
            url,
            progress: 100,
          }));
          setMediaItems(items);
        }
        if (response.data.scheduled_at) {
          setPublishMode('schedule');
          const localSchedule = splitIsoToLocalDateTime(response.data.scheduled_at);
          setScheduleDate(localSchedule.date);
          setScheduleTime(localSchedule.time || formatTimeToHm(new Date()));
        }
      }
    } catch {
      setError(t('posts.errors.loadPost'));
      appToast.error(t('posts.errors.loadPost'));
    } finally {
      setLoadingPost(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, postId, activeWorkspaceId, form, t]);

  useEffect(() => {
    fetchPost();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, postId, activeWorkspaceId]);

  // بارگذاری مجدد فقط لیست دسته‌بندی‌ها — بعد از ایجاد/ویرایش/حذف در دیالوگ مدیریت
  const refetchCategories = useCallback(async () => {
    if (!activeWorkspaceId) return;
    try {
      const { data } = await api.get<CategoryOption[]>(
        `/api/v1/workspaces/${activeWorkspaceId}/posts/categories/list`,
      );
      setCategories(data ?? []);
    } catch {
      // silent — تب مدیریت دسته‌بندی خودش خطا را نمایش می‌دهد
    }
  }, [activeWorkspaceId]);

  // بارگذاری کانال‌ها/دسته‌بندی‌ها/انواع رسانه — مشترک هر دو حالت
  useEffect(() => {
    const loadMeta = async () => {
      if (!activeWorkspaceId) return;
      try {
        const [channelsResponse, categoriesResponse, mediaTypesResponse] =
          await Promise.all([
            api.get<Channel[]>(`/api/v1/workspaces/${activeWorkspaceId}/channels`),
            api.get<CategoryOption[]>(
              `/api/v1/workspaces/${activeWorkspaceId}/posts/categories/list`,
            ),
            api.get<{ content_type: string; max_size: number; ext: string }[]>(
              `/api/v1/workspaces/${activeWorkspaceId}/posts/media/types`,
            ),
          ]);
        const loadedChannels = channelsResponse.data ?? [];
        setChannels(loadedChannels);
        if (
          variant === 'create' &&
          preSelectedChannelId &&
          loadedChannels.some((c) => c.id === preSelectedChannelId)
        ) {
          form.setValue('channelIds', [preSelectedChannelId], { shouldValidate: true });
        }
        setCategories(categoriesResponse.data ?? []);
        if (mediaTypesResponse.data?.length) {
          const nextTypes: Record<string, { maxSize: number; label: string }> = {};
          mediaTypesResponse.data.forEach((item) => {
            nextTypes[item.content_type] = {
              maxSize: item.max_size,
              label: item.ext.toUpperCase(),
            };
          });
          setMediaTypes(nextTypes);
        }
      } catch (err: any) {
        setError(getErrorMessage(err, t('posts.errors.loadInitialData')));
      }
    };
    loadMeta();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorkspaceId, t]);

  const selectedChannelIds = form.watch('channelIds') || [];
  // react-hook-form's watch() returns a fresh array reference for array
  // fields on every render even when the value hasn't changed — never use
  // selectedChannelIds itself as a useEffect dependency (see below).
  const selectedChannelIdsKey = selectedChannelIds.join(',');
  const currentContent = form.watch('content');
  const currentTitle = form.watch('title');

  const selectedChannels = useMemo(
    () => channels.filter((channel) => selectedChannelIds.includes(channel.id)),
    [channels, selectedChannelIds],
  );

  const previewContent = useMemo(
    () => buildPostContent(currentTitle, currentContent),
    [currentTitle, currentContent],
  );

  const firstImageUrl = useMemo(
    () =>
      mediaItems.find(
        (item) =>
          (item.file.size > 0
            ? getMediaKind(item.file.type) === 'image'
            : item.preview.match(/\.(jpg|jpeg|png|webp|gif)(\?|$)/i)) &&
          (item.status === 'uploaded' || item.status === 'uploading'),
      )?.preview,
    [mediaItems],
  );

  const canSubmit = useMemo(() => channels.length > 0, [channels.length]);
  const hasPendingUploads = useMemo(
    () =>
      mediaItems.some(
        (item) => item.status === 'uploading' || item.status === 'pending',
      ),
    [mediaItems],
  );

  const isPublished = post?.status === 'PUBLISHED';
  // یک کانال منتشرشده کافی است متن را واقعاً همگام کند (فعلاً فقط روبیکا، و فقط
  // برای پست‌های بدون رسانه — چون ویرایش کپشن رسانه در روبیکا پشتیبانی نمی‌شود).
  // اگر حتی یک کانال چنین قابلیتی داشته باشد ویرایش متن باز می‌ماند؛ کانال‌هایی
  // که پشتیبانی ندارند (مثل ایتا) هشدار جداگانه‌ی خودشان را نشان می‌دهند.
  const hasExistingMedia = Boolean(post?.media_urls?.length);
  const cannotEditText =
    isPublished &&
    (hasExistingMedia ||
      selectedChannels.length === 0 ||
      selectedChannels.every((c) => {
        const caps = platformCapabilities[c.platform];
        return !caps || !caps.canEditText;
      }));
  const cannotEditMedia =
    isPublished &&
    selectedChannels.some((c) => {
      const caps = platformCapabilities[c.platform];
      return caps && !caps.canEditMedia;
    });

  const handleToggleChannel = (channelId: string) => {
    const next = selectedChannelIds.includes(channelId)
      ? selectedChannelIds.filter((id) => id !== channelId)
      : [...selectedChannelIds, channelId];
    form.setValue('channelIds', next, { shouldValidate: true });
  };

  useEffect(() => {
    setChannelOptions((prev) => {
      let changed = false;
      const next = { ...prev };
      selectedChannelIds.forEach((id) => {
        if (!next[id]) {
          next[id] = { pin: false, view_to_delete: null };
          changed = true;
        }
      });
      Object.keys(next).forEach((k) => {
        if (!selectedChannelIds.includes(k)) {
          delete next[k];
          changed = true;
        }
      });
      // Bail out with the same reference when nothing changed — otherwise
      // this effect (keyed on the ids, not the array reference) would still
      // cause an extra render every time selection-independent state changes.
      return changed ? next : prev;
    });
    // selectedChannelIdsKey (not selectedChannelIds) is the dependency on
    // purpose — see the comment where it's derived above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedChannelIdsKey]);

  const { handleMediaFiles, handleRemoveMedia } = usePostMediaUpload({
    activeWorkspaceId,
    mediaItems,
    setMediaItems,
    mediaTypes,
    mediaInputRef,
    uploadLimits,
    validateFileSize,
    validateTotalSize,
  });

  // ذخیره خودکار پیش‌نویس هر ۶۰ ثانیه
  const autoSaveRef = useRef<(() => Promise<void>) | undefined>(undefined);
  autoSaveRef.current = async () => {
    const values = form.getValues();
    if (!values.content.trim() || !activeWorkspaceId) return;

    const uploadedMedia = mediaItems
      .filter((item) => item.status === 'uploaded')
      .map((item) => item.url);

    const payload = {
      title: values.title?.trim() || undefined,
      content: values.content.trim(),
      channel_ids: selectedChannelIds.length > 0 ? selectedChannelIds : [],
      channel_options: selectedChannelIds.map((id) => ({
        channel_id: id,
        pin: channelOptions[id]?.pin ?? false,
        view_to_delete: channelOptions[id]?.view_to_delete
          ? channelOptions[id].view_to_delete
          : undefined,
      })),
      category_ids:
        values.categoryId && values.categoryId !== 'none'
          ? [values.categoryId]
          : undefined,
      hashtags: normalizeHashtags(values.hashtags),
      media_urls: uploadedMedia.length ? uploadedMedia : undefined,
      is_draft: true,
    };

    try {
      if (!draftIdRef.current) {
        const { data } = await api.post(
          `/api/v1/workspaces/${activeWorkspaceId}/posts/`,
          payload,
        );
        draftIdRef.current = data.id;
      } else {
        await api.put(
          `/api/v1/workspaces/${activeWorkspaceId}/posts/${draftIdRef.current}`,
          payload,
        );
      }
      appToast({ title: t('posts.form.draftSaved'), variant: 'success', duration: 2000 });
    } catch {
      // auto-save failure is silent
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      autoSaveRef.current?.();
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (values: PostFormSchemaType, mode: PublishMode) => {
    if (!activeWorkspaceId) {
      setError(t('posts.form.noActiveWorkspace'));
      return;
    }
    if (!canSubmit) {
      setError(t('posts.form.noChannelToPublish'));
      return;
    }
    if (hasPendingUploads) {
      setError(t('posts.form.waitForUploads'));
      return;
    }
    if (mode === 'schedule' && (!scheduleDate || !scheduleTime)) {
      setError(t('posts.form.specifySchedule'));
      return;
    }

    setIsLoading(true);
    setSubmittingMode(mode);
    setError(null);

    try {
      const uploadedMedia = mediaItems
        .filter((item) => item.status === 'uploaded')
        .map((item) => item.url);

      const scheduledAtIso =
        mode === 'schedule'
          ? combineDateAndTimeToIso(scheduleDate, scheduleTime)
          : variant === 'edit'
            ? null
            : undefined;
      if (mode === 'schedule' && !scheduledAtIso) {
        throw new Error(t('posts.form.invalidSchedule'));
      }

      const payload = {
        title: values.title?.trim() || undefined,
        content: values.content.trim(),
        channel_ids: values.channelIds,
        channel_options: selectedChannelIds.map((id) => ({
          channel_id: id,
          pin: channelOptions[id]?.pin ?? false,
          view_to_delete: channelOptions[id]?.view_to_delete
            ? channelOptions[id].view_to_delete
            : undefined,
        })),
        category_ids:
          values.categoryId && values.categoryId !== 'none'
            ? [values.categoryId]
            : undefined,
        hashtags: normalizeHashtags(values.hashtags),
        media_urls: uploadedMedia.length ? uploadedMedia : undefined,
        scheduled_at: scheduledAtIso,
        is_draft: mode === 'draft',
      };

      const isNewPost = !draftIdRef.current;
      let currentPostId = draftIdRef.current;

      if (currentPostId) {
        await api.put(
          `/api/v1/workspaces/${activeWorkspaceId}/posts/${currentPostId}`,
          payload,
        );
      } else {
        // P1: the backend no longer publishes synchronously as part of this
        // call — it claims the post and queues a Celery task, so `data`
        // here reflects "queued", not the final publish result. The real
        // outcome (published/failed) arrives via the Notification Center,
        // not this response (see B10 — never claim success we don't know).
        const { data } = await api.post(
          `/api/v1/workspaces/${activeWorkspaceId}/posts/`,
          payload,
        );
        currentPostId = data.id;
        draftIdRef.current = currentPostId;
      }

      if (mode === 'publish' && currentPostId && !isNewPost) {
        await api.post(
          `/api/v1/workspaces/${activeWorkspaceId}/posts/${currentPostId}/publish`,
        );
      }

      if (mode === 'schedule') {
        appToast.success(t('posts.form.scheduledSuccess'));
      } else if (mode === 'publish') {
        appToast.success(t('posts.form.queuedForPublish'));
      } else {
        appToast.success(
          variant === 'create'
            ? t('posts.form.draftSavedSuccess')
            : t('posts.form.editSavedSuccess'),
        );
      }

      router.push('/posts/all');
    } catch (err: any) {
      const errorMsg = getErrorMessage(
        err,
        variant === 'create' ? t('posts.errors.savePost') : t('posts.errors.editPost'),
      );
      setError(errorMsg);
      appToast.error(errorMsg);
    } finally {
      setIsLoading(false);
      setSubmittingMode(null);
    }
  };

  return {
    form,
    activeWorkspaceId,
    loadingPost,
    post,
    channels,
    categories,
    mediaItems,
    channelOptions,
    setChannelOptions,
    mediaTypes,
    isLoading,
    error,
    publishMode,
    setPublishMode,
    submittingMode,
    scheduleDate,
    setScheduleDate,
    scheduleTime,
    setScheduleTime,
    mediaInputRef,
    uploadLimits,
    formatSize,
    authorAvatar,
    authorName,
    selectedChannelIds,
    selectedChannels,
    previewContent,
    firstImageUrl,
    canSubmit,
    hasPendingUploads,
    isPublished,
    cannotEditText,
    cannotEditMedia,
    handleToggleChannel,
    handleMediaFiles,
    handleRemoveMedia,
    handleSubmit,
    refetchPost: fetchPost,
    refetchCategories,
    router,
  };
}
