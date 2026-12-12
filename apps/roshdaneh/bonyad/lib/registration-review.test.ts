import assert from 'node:assert/strict'
import test from 'node:test'
import { hasIdentityEvidence, registrationReviewSchema } from './registration-review'

test('requires a manager attestation before approving an application', () => {
  assert.equal(registrationReviewSchema.safeParse({ status: 'APPROVED' }).success, false)
  assert.equal(registrationReviewSchema.safeParse({ status: 'APPROVED', identityVerified: true }).success, true)
  assert.equal(registrationReviewSchema.safeParse({ status: 'APPROVED', identityVerified: true, wantsItekaf: true }).success, false)
  assert.equal(registrationReviewSchema.safeParse({ status: 'APPROVED', identityVerified: true, wantsItekaf: true, clubMembershipVerified: true }).success, true)
  assert.equal(registrationReviewSchema.safeParse({ status: 'REJECTED' }).success, true)
})

test('approval requires a non-empty image document with a supported image MIME type', () => {
  assert.equal(hasIdentityEvidence(null, 'image/jpeg'), false)
  assert.equal(hasIdentityEvidence(new Uint8Array(), 'image/jpeg'), false)
  assert.equal(hasIdentityEvidence(new Uint8Array([1]), 'application/pdf'), false)
  assert.equal(hasIdentityEvidence(new Uint8Array([1]), 'image/webp'), true)
})
