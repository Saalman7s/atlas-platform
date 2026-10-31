import { describe, expect, it } from 'vitest'
import { purchaseBlockingReason } from './share-plan-state'

describe('purchaseBlockingReason — کارت «سهام من»', () => {
  it('عضو کامل که فقط تأیید نکرده ⇒ مسدود نیست (تأیید در دیالوگ خرید)', () => {
    expect(purchaseBlockingReason({ ok: false, reason: 'PROFILE_NOT_CONFIRMED', message: 'x' })).toBeNull()
  })

  it('مجاز ⇒ null', () => {
    expect(purchaseBlockingReason({ ok: true })).toBeNull()
    expect(purchaseBlockingReason(undefined)).toBeNull()
  })

  it.each(['PROFILE_INCOMPLETE', 'IDENTITY_UNVERIFIED', 'IDENTITY_NEEDS_REVIEW', 'NOT_IN_LATEST_ROSTER', 'ABSENT'] as const)(
    '%s ⇒ همچنان مسدود',
    (reason) => {
      expect(purchaseBlockingReason({ ok: false, reason, message: 'x' })).toEqual({ ok: false, reason, message: 'x' })
    },
  )
})
