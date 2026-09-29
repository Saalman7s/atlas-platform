import { useMemo } from 'react';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { WorkspaceType } from '@/types';

export interface WorkspaceCapabilities {
  activeWorkspaceType: WorkspaceType | null;
  activeWorkspaceId: string | null;
  hasMembers: boolean;
  hasTeams: boolean;
  canAccess: (requiredTypes: WorkspaceType[]) => boolean;
  isSubscriptionExpired: boolean;
}

export function useWorkspaceCapabilities(): WorkspaceCapabilities {
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);

  return useMemo(() => {
    const active = workspaces.find((ws) => ws.id === activeWorkspaceId) ?? null;
    const type = active?.type ?? null;

    const hasMembers = type === 'team' || type === 'organization';
    const hasTeams = type === 'organization';

    const canAccess = (requiredTypes: WorkspaceType[]) => {
      if (!type) return false;
      return requiredTypes.includes(type);
    };

    const isSubscriptionExpired = active?.subscription_status === 'expired';

    return {
      activeWorkspaceType: type,
      activeWorkspaceId,
      hasMembers,
      hasTeams,
      canAccess,
      isSubscriptionExpired,
    };
  }, [workspaces, activeWorkspaceId]);
}
