import assert from 'node:assert/strict'
import { resolveActiveWorkspaceId } from '../active-workspace'
import { hasRole, hasWorkspaceCapability } from '../guards'
import type { WorkspaceLike } from '../types'

interface Workspace extends WorkspaceLike {
  name: string
}

const workspaces: Workspace[] = [
  { id: 'ws-1', ownerId: 'user-a', name: 'Personal' },
  { id: 'ws-2', ownerId: 'user-b', name: 'Team B' },
  { id: 'ws-3', ownerId: 'user-c', name: 'Org C' },
]

// (الف) stored id is still in the list → keep it, even if the user owns another one
assert.equal(
  resolveActiveWorkspaceId(workspaces, 'ws-2', 'user-a'),
  'ws-2',
  'a stored id still in the list should win over the owned workspace',
)

// (ب) stored id no longer in the list → fall back to the workspace the user owns
assert.equal(
  resolveActiveWorkspaceId(workspaces, 'ws-9-deleted', 'user-c'),
  'ws-3',
  'a stale stored id should fall back to the workspace the user owns',
)

// (ج) no stored id and the user owns none → first workspace in the list
assert.equal(
  resolveActiveWorkspaceId(workspaces, null, 'user-z'),
  'ws-1',
  'no stored id and no owned workspace should fall back to the first workspace',
)

// empty list → null, never throws
assert.equal(resolveActiveWorkspaceId([], 'ws-1', 'user-a'), null, 'an empty workspace list should resolve to null')

console.log('✅ @atlas/workspace: active-workspace-selection rule — all 3 scenarios passed')

// --- role/capability guard --------------------------------------------------

type Role = 'OWNER' | 'ADMIN' | 'MEMBER'
type Cap = 'billing.manage' | 'members.invite' | 'teams.manage'

assert.equal(hasRole<Role>('ADMIN', ['OWNER', 'ADMIN']), true, 'a role in the allowed set should pass')
assert.equal(hasRole<Role>('MEMBER', ['OWNER', 'ADMIN']), false, 'a role outside the allowed set should fail')
assert.equal(hasRole<Role>(null, ['OWNER', 'ADMIN']), false, 'a missing role should never pass, not throw')

// capabilitiesOf is an injected function of the workspace — not a switch on a
// hardcoded workspace-type string (PLAN §9-3, axis 2)
const capabilitiesOf = (workspace: Workspace): Cap[] =>
  workspace.id === 'ws-3' ? ['billing.manage', 'members.invite', 'teams.manage'] : ['members.invite']

const orgWorkspace = workspaces.find((w) => w.id === 'ws-3') ?? null
const personalWorkspace = workspaces.find((w) => w.id === 'ws-1') ?? null

// role که دارد — org workspace has teams.manage
assert.equal(
  hasWorkspaceCapability(orgWorkspace, 'teams.manage', capabilitiesOf),
  true,
  'a workspace with the required capability should pass',
)
// role که ندارد — personal workspace lacks teams.manage
assert.equal(
  hasWorkspaceCapability(personalWorkspace, 'teams.manage', capabilitiesOf),
  false,
  'a workspace without the required capability should fail',
)
assert.equal(
  hasWorkspaceCapability(null, 'teams.manage', capabilitiesOf),
  false,
  'a missing workspace should never pass, not throw',
)

// Set-shaped capabilitiesOf must work identically to the array-shaped one above
const capabilitiesOfSet = (workspace: Workspace): ReadonlySet<Cap> => new Set(capabilitiesOf(workspace))
assert.equal(
  hasWorkspaceCapability(orgWorkspace, 'billing.manage', capabilitiesOfSet),
  true,
  'a Set-shaped capabilitiesOf should work the same as an array-shaped one',
)

console.log('✅ @atlas/workspace: role/capability guard — all scenarios passed')
