import assert from 'node:assert/strict'
import test from 'node:test'
import { shouldPromoteItekafWaitlist } from './waitlist'

test('promotes only when a capacity-limited program has a free seat and a waitlist', () => {
  assert.equal(shouldPromoteItekafWaitlist({ capacity: 30, activeApplications: 29, waitlistedApplications: 2 }), true)
  assert.equal(shouldPromoteItekafWaitlist({ capacity: 30, activeApplications: 30, waitlistedApplications: 2 }), false)
  assert.equal(shouldPromoteItekafWaitlist({ capacity: 30, activeApplications: 29, waitlistedApplications: 0 }), false)
  assert.equal(shouldPromoteItekafWaitlist({ capacity: null, activeApplications: 4, waitlistedApplications: 2 }), false)
})
