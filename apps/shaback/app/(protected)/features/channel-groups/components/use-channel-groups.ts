import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-handler';
import { appToast } from '@/components/common/app-toast';
import type { Channel } from '@/types';

export interface ChannelGroupChannelSummary {
  id: string;
  platform: Channel['platform'];
  channel_name: string;
  channel_username?: string | null;
  logo_url?: string | null;
  status: Channel['status'];
}

export type SignatureElementType =
  | 'comments_link'
  | 'cross_platform_links'
  | 'support_handle'
  | 'invite_link'
  | 'custom_text';

export interface SignatureElementSetting {
  type: SignatureElementType;
  enabled: boolean;
}

export interface SignatureChannelLinks {
  comments_link?: string | null;
  invite_link?: string | null;
}

export interface SignatureSettings {
  enabled: boolean;
  elements: SignatureElementSetting[];
  support_handle?: string | null;
  custom_text?: string | null;
  cross_platform_label?: string | null;
  separator: 'none' | 'divider';
  per_channel: Record<string, SignatureChannelLinks>;
}

export const DEFAULT_SIGNATURE_ELEMENTS: SignatureElementSetting[] = [
  { type: 'custom_text', enabled: false },
  { type: 'comments_link', enabled: false },
  { type: 'cross_platform_links', enabled: false },
  { type: 'invite_link', enabled: false },
  { type: 'support_handle', enabled: false },
];

export const emptySignatureSettings = (): SignatureSettings => ({
  enabled: false,
  elements: DEFAULT_SIGNATURE_ELEMENTS.map((el) => ({ ...el })),
  support_handle: '',
  custom_text: '',
  cross_platform_label: '',
  separator: 'divider',
  per_channel: {},
});

export interface ChannelGroup {
  id: string;
  workspace_id: string;
  name: string;
  base_hashtags: string[];
  signature_settings: SignatureSettings | null;
  created_at: string;
  updated_at: string;
  channels: ChannelGroupChannelSummary[];
}

const groupsKey = (workspaceId: string | null) => ['channel-groups', workspaceId];

export function useChannelGroups(workspaceId: string | null) {
  return useQuery({
    queryKey: groupsKey(workspaceId),
    queryFn: async () => {
      const { data } = await api.get<ChannelGroup[]>(
        `/api/v1/workspaces/${workspaceId}/channel-groups/`,
      );
      return Array.isArray(data) ? data : [];
    },
    enabled: !!workspaceId,
  });
}

export function useWorkspaceChannelsForGroups(workspaceId: string | null) {
  return useQuery({
    queryKey: ['channel-groups', 'channels', workspaceId],
    queryFn: async () => {
      const { data } = await api.get<Channel[]>(`/api/v1/workspaces/${workspaceId}/channels/`);
      return Array.isArray(data) ? data : [];
    },
    enabled: !!workspaceId,
  });
}

export function useCreateChannelGroup(workspaceId: string | null) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (name: string) => {
      const { data } = await api.post<ChannelGroup>(
        `/api/v1/workspaces/${workspaceId}/channel-groups/`,
        { name },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: groupsKey(workspaceId) });
      appToast({ title: t('channelGroups.messages.groupCreated'), variant: 'success' });
    },
    onError: (error) => {
      appToast({ title: getErrorMessage(error), variant: 'error' });
    },
  });
}

export function useRenameChannelGroup(workspaceId: string | null) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ groupId, name }: { groupId: string; name: string }) => {
      const { data } = await api.put<ChannelGroup>(
        `/api/v1/workspaces/${workspaceId}/channel-groups/${groupId}`,
        { name },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: groupsKey(workspaceId) });
      appToast({ title: t('channelGroups.messages.groupRenamed'), variant: 'success' });
    },
    onError: (error) => {
      appToast({ title: getErrorMessage(error), variant: 'error' });
    },
  });
}

export function useSetChannelGroupChannels(workspaceId: string | null) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ groupId, channelIds }: { groupId: string; channelIds: string[] }) => {
      const { data } = await api.put<ChannelGroup>(
        `/api/v1/workspaces/${workspaceId}/channel-groups/${groupId}/channels`,
        { channel_ids: channelIds },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: groupsKey(workspaceId) });
      appToast({ title: t('channelGroups.messages.groupChannelsUpdated'), variant: 'success' });
    },
    onError: (error) => {
      appToast({ title: getErrorMessage(error), variant: 'error' });
    },
  });
}

export function useSetChannelGroupBaseHashtags(workspaceId: string | null) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ groupId, hashtags }: { groupId: string; hashtags: string[] }) => {
      const { data } = await api.put<ChannelGroup>(
        `/api/v1/workspaces/${workspaceId}/channel-groups/${groupId}/base-hashtags`,
        { hashtags },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: groupsKey(workspaceId) });
      appToast({ title: t('channelGroups.messages.baseHashtagsUpdated'), variant: 'success' });
    },
    onError: (error) => {
      appToast({ title: getErrorMessage(error), variant: 'error' });
    },
  });
}

export function useUpdateChannelGroupSignature(workspaceId: string | null) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      groupId,
      signatureSettings,
    }: {
      groupId: string;
      signatureSettings: SignatureSettings;
    }) => {
      const { data } = await api.put<ChannelGroup>(
        `/api/v1/workspaces/${workspaceId}/channel-groups/${groupId}/signature`,
        { signature_settings: signatureSettings },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: groupsKey(workspaceId) });
      appToast({ title: t('channelGroups.messages.signatureUpdated'), variant: 'success' });
    },
    onError: (error) => {
      appToast({ title: getErrorMessage(error), variant: 'error' });
    },
  });
}

export interface SignaturePreviewResult {
  signature_html: string;
  combined_html: string;
  fits: boolean;
  limit: number;
  estimated_length: number;
}

/** Resolves the channel-group signature for one channel — an unsaved
 * `signatureSettingsOverride` previews a draft (the settings editor, before
 * Save); omitting it uses the group's saved settings (the post-compose
 * preview panel). Single backend source of truth — see
 * backend/app/services/posts/signature_service.py. */
export async function fetchSignaturePreview(
  workspaceId: string,
  channelId: string,
  params: { content?: string; isCaption?: boolean; signatureSettingsOverride?: SignatureSettings },
): Promise<SignaturePreviewResult> {
  const { data } = await api.post<SignaturePreviewResult>(
    `/api/v1/workspaces/${workspaceId}/channels/${channelId}/signature-preview`,
    {
      content: params.content ?? '',
      is_caption: params.isCaption ?? false,
      signature_settings_override: params.signatureSettingsOverride ?? null,
    },
  );
  return data;
}

export function useDeleteChannelGroup(workspaceId: string | null) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (groupId: string) => {
      await api.delete(`/api/v1/workspaces/${workspaceId}/channel-groups/${groupId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: groupsKey(workspaceId) });
      appToast({ title: t('channelGroups.messages.groupDeleted'), variant: 'success' });
    },
    onError: (error) => {
      appToast({ title: getErrorMessage(error), variant: 'error' });
    },
  });
}
