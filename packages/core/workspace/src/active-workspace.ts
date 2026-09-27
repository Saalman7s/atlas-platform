import type { ActiveWorkspaceStorage, UserId, WorkspaceId, WorkspaceLike } from './types'

const DEFAULT_STORAGE_KEY = 'active_workspace_id'

/**
 * Active-workspace selection rule — lifted verbatim (order of precedence) from
 * shaback's `frontend/store/workspaceStore.ts` → `resolveActiveWorkspaceId`,
 * which is the model reference named by the card because its ordering has
 * already proven itself in production:
 *
 *   1. the stored id, if it is still in the workspace list
 *   2. the workspace the current user owns
 *   3. the first workspace in the list
 *
 * Returns `null` only when `workspaces` is empty.
 */
export function resolveActiveWorkspaceId<W extends WorkspaceLike>(
  workspaces: readonly W[],
  storedId: WorkspaceId | null | undefined,
  currentUserId: UserId | null | undefined,
): WorkspaceId | null {
  if (storedId && workspaces.some((workspace) => workspace.id === storedId)) {
    return storedId
  }

  const owned = currentUserId ? workspaces.find((workspace) => workspace.ownerId === currentUserId) : undefined
  if (owned) {
    return owned.id
  }

  return workspaces[0]?.id ?? null
}

/**
 * Ready-made `'local'` strategy — plain browser `localStorage`, no framework
 * dependency, safe to use from `core`. SSR-safe: reads/writes are no-ops when
 * `window` is not defined.
 */
export function createLocalActiveWorkspaceStorage(key: string = DEFAULT_STORAGE_KEY): ActiveWorkspaceStorage {
  return {
    read() {
      if (typeof window === 'undefined') return null
      return window.localStorage.getItem(key)
    },
    write(id) {
      if (typeof window === 'undefined') return
      if (id) {
        window.localStorage.setItem(key, id)
      } else {
        window.localStorage.removeItem(key)
      }
    },
  }
}
