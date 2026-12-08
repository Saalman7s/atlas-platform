import assert from 'node:assert/strict'
import test from 'node:test'
import { reportDecisionSchema, reportInputSchema } from './explore/reports'

test('requires a useful explanation for an other report reason', () => {
  assert.equal(reportInputSchema.safeParse({ reason: 'OTHER' }).success, false)
  assert.equal(reportInputSchema.safeParse({ reason: 'OTHER', details: 'این محتوا نامناسب است' }).success, true)
  assert.equal(reportInputSchema.safeParse({ reason: 'SPAM' }).success, true)
})

test('moderation actions accept only hide or dismiss decisions', () => {
  assert.equal(reportDecisionSchema.safeParse({ decision: 'HIDE_POST' }).success, true)
  assert.equal(reportDecisionSchema.safeParse({ decision: 'DISMISS' }).success, true)
  assert.equal(reportDecisionSchema.safeParse({ decision: 'DELETE_USER' }).success, false)
})
