import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/axios';
import { useAuthStore } from '@/store/authStore';
import type { NotificationChannel, NotificationCategory, NotificationPreferences } from '@/types';

const QUERY_KEY = ['notification-preferences'];

export function useNotificationPreferences() {
  const token = useAuthStore((state) => state.token);

  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const { data } = await api.get<NotificationPreferences>('/api/v1/account/notification-preferences/');
      return data;
    },
    enabled: !!token,
  });
}

export function useUpdateNotificationMaster() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (enabled: boolean) => {
      await api.put('/api/v1/account/notification-preferences/master', { enabled });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}

export function useUpdateNotificationItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      category: NotificationCategory;
      channel: NotificationChannel;
      enabled: boolean;
    }) => {
      await api.put('/api/v1/account/notification-preferences/item', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}

export function useUpdateNotificationBulk() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { channel: NotificationChannel; enabled: boolean }) => {
      await api.put('/api/v1/account/notification-preferences/bulk', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}
