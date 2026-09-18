import assert from 'node:assert/strict'
import { definePlanModel, resolveCapabilities } from '../plan-model'

type Cap = 'a' | 'b' | 'c' | 'd'

const matrixModel = definePlanModel<Cap>({
  mode: 'matrix',
  roles: ['ROLE_X', 'STAFF'],
  plans: [
    { key: 'basic', label: 'Basic' },
    { key: 'golden', label: 'Golden' },
  ],
  capabilities: [
    { key: 'a', label: 'a' },
    { key: 'b', label: 'b' },
    { key: 'c', label: 'c' },
    { key: 'd', label: 'd' },
  ],
  grantOnlyRoles: ['STAFF'],
  grants: {
    'ROLE_X:basic': ['a'],
    'ROLE_X:golden': ['a', 'b'],
  },
})

// 1) matrix: capability = f(role, plan)
assert.deepEqual(
  [...resolveCapabilities(matrixModel, { roleKey: 'ROLE_X', planKey: 'basic' })].sort(),
  ['a'],
  'matrix basic should only grant a',
)
assert.deepEqual(
  [...resolveCapabilities(matrixModel, { roleKey: 'ROLE_X', planKey: 'golden' })].sort(),
  ['a', 'b'],
  'matrix golden should grant a and b',
)
// unknown planKey never throws, resolves empty (+ customGrants)
assert.deepEqual(
  [...resolveCapabilities(matrixModel, { roleKey: 'ROLE_X', planKey: 'nope' })],
  [],
  'unknown planKey should resolve to an empty set, not throw',
)

const levelsModel = definePlanModel<Cap>({
  mode: 'levels',
  roles: ['ROLE_X'],
  plans: [
    { key: 'l1', label: 'Level 1' },
    { key: 'l2', label: 'Level 2' },
    { key: 'l3', label: 'Level 3' },
  ],
  capabilities: [
    { key: 'a', label: 'a' },
    { key: 'b', label: 'b' },
    { key: 'c', label: 'c' },
    { key: 'd', label: 'd' },
  ],
  grants: {
    l1: ['a'],
    l2: ['b'],
    l3: ['c'],
  },
})

// 2) levels: each level accumulates everything below it in chain order
assert.deepEqual(
  [...resolveCapabilities(levelsModel, { roleKey: 'ROLE_X', planKey: 'l2' })].sort(),
  ['a', 'b'],
  'levels l2 should accumulate l1 + l2',
)
assert.deepEqual(
  [...resolveCapabilities(levelsModel, { roleKey: 'ROLE_X', planKey: 'l3' })].sort(),
  ['a', 'b', 'c'],
  'levels l3 should accumulate l1 + l2 + l3',
)

// 3) customGrants (PermissionGrant) are always added, in both modes
assert.deepEqual(
  [...resolveCapabilities(matrixModel, { roleKey: 'ROLE_X', planKey: 'basic', customGrants: ['d'] })].sort(),
  ['a', 'd'],
  'customGrants should be added on top of the plan grants',
)
assert.deepEqual(
  [...resolveCapabilities(levelsModel, { roleKey: 'ROLE_X', planKey: 'l1', customGrants: ['d'] })].sort(),
  ['a', 'd'],
  'customGrants should be added on top of the level grants',
)

// 4) grantOnlyRoles (STAFF): nothing from the plan, only customGrants
assert.deepEqual(
  [...resolveCapabilities(matrixModel, { roleKey: 'STAFF', planKey: 'golden' })],
  [],
  'STAFF should get nothing from the plan',
)
assert.deepEqual(
  [...resolveCapabilities(matrixModel, { roleKey: 'STAFF', planKey: 'golden', customGrants: ['c'] })],
  ['c'],
  'STAFF should get exactly its customGrants',
)

console.log('✅ @atlas/entitlements: all plan-model checks passed')
