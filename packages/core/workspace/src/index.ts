export type {
  ActiveWorkspaceStorage,
  ActiveWorkspaceStorageKind,
  CapabilitiesOf,
  UserId,
  WorkspaceAdapter,
  WorkspaceId,
  WorkspaceLike,
  WorkspaceMembership,
} from './types'
export { createLocalActiveWorkspaceStorage, resolveActiveWorkspaceId } from './active-workspace'
export { hasRole, hasWorkspaceCapability } from './guards'
