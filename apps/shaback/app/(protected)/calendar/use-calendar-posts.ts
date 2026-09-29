import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-handler';
import { appToast } from '@/components/common/app-toast';
import type { PostDetailResponse } from '@/types';
import type { CalendarEvent, EventColor } from '@/components/ui/calendar/types';

// Real backend values are UPPERCASE (backend/app/models/post.py) even though
// frontend/types/index.ts's PostStatus type is (incorrectly) lowercase.
const STATUS_COLOR: Record<string, EventColor> = {
  DRAFT: 'amber',
  SCHEDULED: 'sky',
  PUBLISHING: 'violet',
  PUBLISHED: 'emerald',
  FAILED: 'rose',
  CANCELLED: 'rose',
  PAUSED: 'orange',
};

// Only these statuses can be rescheduled by dragging on the calendar.
const DRAGGABLE_STATUSES = new Set(['DRAFT', 'SCHEDULED', 'FAILED', 'PAUSED']);

export interface PostCalendarEvent extends CalendarEvent {
  status: string;
}

function postAnchorDate(post: PostDetailResponse): Date | null {
  const raw = post.scheduled_at ?? post.published_at ?? post.created_at;
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function postToCalendarEvent(post: PostDetailResponse, t: TFunction): PostCalendarEvent | null {
  const start = postAnchorDate(post);
  if (!start) return null;

  return {
    id: post.id,
    title: post.title || post.content.slice(0, 60) || t('calendar.untitled'),
    start,
    end: start,
    allDay: false,
    color: STATUS_COLOR[post.status] ?? 'sky',
    status: post.status,
    draggable: DRAGGABLE_STATUSES.has(post.status),
  };
}

export function useCalendarPosts(
  workspaceId: string | null,
  scheduledFrom: string,
  scheduledTo: string,
  filters: { status?: string; channelId?: string },
) {
  return useQuery({
    queryKey: ['calendar', 'posts', workspaceId, scheduledFrom, scheduledTo, filters],
    queryFn: async () => {
      const { data } = await api.get<PostDetailResponse[]>(
        `/api/v1/workspaces/${workspaceId}/posts/`,
        {
          params: {
            scheduled_from: scheduledFrom,
            scheduled_to: scheduledTo,
            status: filters.status,
            channel_id: filters.channelId,
            limit: 100,
          },
        },
      );
      return Array.isArray(data) ? data : [];
    },
    enabled: !!workspaceId,
  });
}

export function useReschedulePost(workspaceId: string | null) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ postId, scheduledAtIso }: { postId: string; scheduledAtIso: string }) => {
      await api.post(`/api/v1/workspaces/${workspaceId}/posts/${postId}/schedule`, {
        scheduled_at: scheduledAtIso,
      });
    },
    onMutate: async ({ postId, scheduledAtIso }) => {
      await queryClient.cancelQueries({ queryKey: ['calendar', 'posts', workspaceId] });

      const previousQueries = queryClient.getQueriesData<PostDetailResponse[]>({
        queryKey: ['calendar', 'posts', workspaceId],
      });

      queryClient.setQueriesData<PostDetailResponse[]>(
        { queryKey: ['calendar', 'posts', workspaceId] },
        (old) =>
          old?.map((post) =>
            post.id === postId
              ? { ...post, scheduled_at: scheduledAtIso, status: 'SCHEDULED' as PostDetailResponse['status'] }
              : post,
          ),
      );

      return { previousQueries };
    },
    onError: (error, _variables, context) => {
      context?.previousQueries.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data);
      });
      appToast({ title: getErrorMessage(error), variant: 'error' });
    },
    onSuccess: () => {
      appToast({ title: t('calendar.scheduleUpdated'), variant: 'success' });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar', 'posts', workspaceId] });
    },
  });
}
