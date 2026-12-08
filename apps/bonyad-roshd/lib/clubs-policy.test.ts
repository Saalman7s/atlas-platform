import assert from 'node:assert/strict'
import test from 'node:test'
import { canRemoveActiveOwner } from './clubs/policy'

test('a club keeps at least one active owner', () => {
  assert.equal(canRemoveActiveOwner('OWNER', 0), false)
  assert.equal(canRemoveActiveOwner('OWNER', 1), true)
  assert.equal(canRemoveActiveOwner('MANAGER', 0), true)
  assert.equal(canRemoveActiveOwner('MEMBER', 0), true)
})
