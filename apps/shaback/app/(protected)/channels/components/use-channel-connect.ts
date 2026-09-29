import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-handler';
import { useWorkspaceStore } from '@/store/workspaceStore';

interface ChannelInfo {
  channel_name?: string;
  has_logo?: boolean;
  [key: string]: unknown;
}

export function useChannelConnect(platform: string) {
  const { t } = useTranslation();
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const fetchWorkspaces = useWorkspaceStore((s) => s.fetchWorkspaces);
  const workspaceError = useWorkspaceStore((s) => s.error);

  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const [createdChannelId, setCreatedChannelId] = useState('');
  const [channelInfo, setChannelInfo] = useState<ChannelInfo | null>(null);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const connect = useCallback(
    async (payload: Record<string, unknown>) => {
      if (!activeWorkspaceId) return { success: false };
      setConnecting(true);
      setError('');

      try {
        const { data: ch } = await api.post(
          `/api/v1/workspaces/${activeWorkspaceId}/channels`,
          { platform: platform.toUpperCase(), ...payload },
        );

        setCreatedChannelId(ch.id);

        const { data: verifyResult } = await api.post(
          `/api/v1/workspaces/${activeWorkspaceId}/channels/${ch.id}/verify-send`,
        );

        if (verifyResult.success) {
          setChannelInfo(verifyResult.channel_info ?? null);
          setConnected(true);
          return {
            success: true,
            channelId: ch.id as string,
            channelInfo: verifyResult.channel_info as ChannelInfo | undefined,
          };
        }

        setError(verifyResult.message || t('channels.useChannelConnect.verifyFailed'));
        return { success: false };
      } catch (err) {
        setError(getErrorMessage(err, t('channels.useChannelConnect.connectFailed')));
        return { success: false };
      } finally {
        setConnecting(false);
      }
    },
    [activeWorkspaceId, platform, t],
  );

  return {
    activeWorkspaceId,
    workspaceError,
    fetchWorkspaces,
    connecting,
    error,
    connected,
    createdChannelId,
    channelInfo,
    connect,
  };
}
