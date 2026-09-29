import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import { useAuthStore } from '@/store/authStore';
import type { AppNotification, NotificationFilter } from '@/types';

const PAGE_SIZE = 20;

export function useUnreadCount() {
  const token = useAuthStore((state) => state.token);

  return useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: async () => {
      const { data } = await api.get<{ count: number }>(
        '/api/v1/notifications/unread-count',
      );
      return data.count ?? 0;
    },
    enabled: !!token,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
}

export function useNotificationsList(filter: NotificationFilter, enabled: boolean, limit: number = PAGE_SIZE) {
  return useQuery({
    queryKey: ['notifications', 'list', filter, limit],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/notifications/', {
        params: { filter, skip: 0, limit },
      });
      return Array.isArray(data) ? (data as AppNotification[]) : [];
    },
    enabled,
  });
}

export { PAGE_SIZE as NOTIFICATIONS_PAGE_SIZE };

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      await api.post(`/api/v1/notifications/${notificationId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await api.post('/api/v1/notifications/read-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useArchiveAllNotifications() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await api.post('/api/v1/notifications/archive-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
