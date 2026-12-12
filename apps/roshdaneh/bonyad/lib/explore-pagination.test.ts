import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeExploreCursor, encodeExploreCursor } from './explore/pagination'

test('Explore cursor round-trips the stable creation time and post id', () => {
  const expected = { id: 'post_123', createdAt: new Date('2026-12-09T12:30:45.123Z') }
  assert.deepEqual(decodeExploreCursor(encodeExploreCursor(expected)), expected)
})

test('invalid, oversized, and malformed cursors are rejected', () => {
  assert.equal(decodeExploreCursor(null), null)
  assert.equal(decodeExploreCursor('not-base64-json'), null)
  assert.equal(decodeExploreCursor(Buffer.from(JSON.stringify({ id: '', createdAt: 'invalid' })).toString('base64url')), null)
  assert.equal(decodeExploreCursor('a'.repeat(513)), null)
})
