import { api } from '@/lib/axios';
import { useAuthStore } from '@/store/authStore';
import type { Workspace } from '@/types';
import { create } from 'zustand';

const ACTIVE_WORKSPACE_KEY = 'active_workspace_id';

interface WorkspaceState {
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  isLoading: boolean;
  isLoaded: boolean;
  error: string | null;

  fetchWorkspaces: (options?: { force?: boolean }) => Promise<void>;
  setActiveWorkspace: (workspaceId: string) => void;
  clearError: () => void;
  reset: () => void;
}

const resolveActiveWorkspaceId = (
  workspaces: Workspace[],
  storedId: string | null,
  currentUserId: string | null | undefined
) => {
  if (storedId && workspaces.some((workspace) => workspace.id === storedId)) {
    return storedId;
  }
  const owned = currentUserId
    ? workspaces.find((workspace) => workspace.owner_id === currentUserId)
    : undefined;
  if (owned) {
    return owned.id;
  }
  return workspaces.length > 0 ? workspaces[0].id : null;
};

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspaces: [],
  activeWorkspaceId: null,
  isLoading: false,
  isLoaded: false,
  error: null,

  fetchWorkspaces: async (options) => {
    const { isLoading, isLoaded } = get();
    if (!options?.force && (isLoading || isLoaded)) {
      return;
    }

    set({ isLoading: true, error: null });

    const storedId =
      typeof window !== 'undefined'
        ? localStorage.getItem(ACTIVE_WORKSPACE_KEY)
        : null;

    try {
      const { data } = await api.get<Workspace[]>('/api/v1/workspaces/');
      const currentUserId = useAuthStore.getState().user?.id;
      const activeId = resolveActiveWorkspaceId(data, storedId, currentUserId);

      set({
        workspaces: data,
        activeWorkspaceId: activeId,
        isLoading: false,
        isLoaded: true,
      });

      if (typeof window !== 'undefined') {
        if (activeId) {
          localStorage.setItem(ACTIVE_WORKSPACE_KEY, activeId);
        } else {
          localStorage.removeItem(ACTIVE_WORKSPACE_KEY);
        }
      }
    } catch (err: any) {
      const message = err?.response?.data?.detail || 'خطا در دریافت فضاهای کاری';
      set({ error: message, isLoading: false });
    }
  },

  setActiveWorkspace: (workspaceId: string) => {
    set({ activeWorkspaceId: workspaceId });
    if (typeof window !== 'undefined') {
      localStorage.setItem(ACTIVE_WORKSPACE_KEY, workspaceId);
    }
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set({
      workspaces: [],
      activeWorkspaceId: null,
      isLoading: false,
      isLoaded: false,
      error: null,
    });
  },
}));
