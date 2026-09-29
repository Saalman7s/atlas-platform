import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-handler';
import { appToast } from '@/components/common/app-toast';

export interface WorkspaceOccasion {
  id: string;
  workspace_id: string;
  title: string;
  jalali_month: number;
  jalali_day: number;
  recurring: boolean;
  color?: string | null;
  created_by: string;
  created_at: string;
}

export interface OccasionCreateInput {
  title: string;
  jalali_month: number;
  jalali_day: number;
  recurring?: boolean;
  color?: string;
}

export function useWorkspaceOccasions(workspaceId: string | null) {
  return useQuery({
    queryKey: ['calendar', 'occasions', workspaceId],
    queryFn: async () => {
      const { data } = await api.get<WorkspaceOccasion[]>(
        `/api/v1/workspaces/${workspaceId}/occasions/`,
      );
      return Array.isArray(data) ? data : [];
    },
    enabled: !!workspaceId,
  });
}

export function useCreateOccasion(workspaceId: string | null) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: OccasionCreateInput) => {
      const { data } = await api.post<WorkspaceOccasion>(
        `/api/v1/workspaces/${workspaceId}/occasions/`,
        input,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar', 'occasions', workspaceId] });
      appToast({ title: t('calendar.occasions.created'), variant: 'success' });
    },
    onError: (error) => {
      appToast({ title: getErrorMessage(error), variant: 'error' });
    },
  });
}

export function useDeleteOccasion(workspaceId: string | null) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (occasionId: string) => {
      await api.delete(`/api/v1/workspaces/${workspaceId}/occasions/${occasionId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar', 'occasions', workspaceId] });
      appToast({ title: t('calendar.occasions.deleted'), variant: 'success' });
    },
    onError: (error) => {
      appToast({ title: getErrorMessage(error), variant: 'error' });
    },
  });
}
