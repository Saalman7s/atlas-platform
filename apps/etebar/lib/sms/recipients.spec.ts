// lib/sms/recipients.spec.ts — pure unit tests (ETB-M28 card 06). No DB, no provider, no network:
// asserts the shape of `buildRecipientWhere` for several filter combinations and the
// dedupe-by-mobile helper.
import { describe, expect, it } from 'vitest'
import { buildRecipientWhere, dedupeByMobile, type ResolvedRecipient } from './recipients'

const SUPER_ADMIN = { role: 'SUPER_ADMIN', organizationId: null }
const ADMIN = { role: 'ADMIN', organizationId: 'org-1' }

describe('buildRecipientWhere', () => {
  it('always forces the unconditional guards', () => {
    const where = buildRecipientWhere(undefined, ADMIN)
    expect(where).toMatchObject({
      organizationId: 'org-1',
      deletedAt: null,
      mobile: { not: null },
      smsOptOut: false,
    })
  })

  it('leaves organizationId out of scope for SUPER_ADMIN (getOrgFilter → null)', () => {
    const where = buildRecipientWhere(undefined, SUPER_ADMIN)
    expect(where).not.toHaveProperty('organizationId')
    expect(where).toMatchObject({ deletedAt: null, mobile: { not: null }, smsOptOut: false })
  })

  it('ignores an unknown/invalid enum value instead of throwing or applying it', () => {
    const where = buildRecipientWhere({ status: 'NOT_A_REAL_STATUS' }, ADMIN)
    expect(where).not.toHaveProperty('status')
  })

  it('applies a valid status filter', () => {
    const where = buildRecipientWhere({ status: 'ACTIVE' }, ADMIN)
    expect(where).toMatchObject({ status: 'ACTIVE' })
  })

  it('applies a valid employmentType filter', () => {
    const where = buildRecipientWhere({ employmentType: 'PERMANENT' }, ADMIN)
    expect(where).toHaveProperty('employmentType')
  })

  it('composes a text search into an OR group via mergeSearchOr(buildPersonFieldsOr(...))', () => {
    const where = buildRecipientWhere({ search: 'علی احمدی' }, ADMIN)
    expect(where).toHaveProperty('OR')
    expect(Array.isArray((where as { OR: unknown[] }).OR)).toBe(true)
  })

  it('delegates roster/attendance/identity filters to the shared helpers (no re-derived semantics)', () => {
    const where = buildRecipientWhere({ roster: 'PERMANENT', attendance: 'PRESENT', identity: 'VERIFIED' }, ADMIN)
    expect(where).toMatchObject({
      rosterStatus: 'LISTED',
      rosterListType: 'PERMANENT',
      attendanceStatus: 'PRESENT',
      identityVerifiedAt: { not: null },
      mobileVerifiedAt: { not: null },
    })
  })

  it('combines several filters with the unconditional guards still present', () => {
    const where = buildRecipientWhere({ workCity: 'تهران', contractorName: 'شرکت الف', gender: 'MALE' }, ADMIN)
    expect(where).toMatchObject({
      organizationId: 'org-1',
      deletedAt: null,
      mobile: { not: null },
      smsOptOut: false,
      gender: 'MALE',
      workCity: { contains: 'تهران', mode: 'insensitive' },
      contractorName: { contains: 'شرکت الف', mode: 'insensitive' },
    })
  })
})

describe('dedupeByMobile', () => {
  const recipient = (personnelId: string, mobile: string): ResolvedRecipient => ({
    personnelId,
    mobile,
    fullName: `کاربر ${personnelId}`,
  })

  it('drops a later row sharing the same mobile, keeping the first', () => {
    const result = dedupeByMobile([recipient('a', '09120000001'), recipient('b', '09120000001')])
    expect(result).toHaveLength(1)
    expect(result[0]?.personnelId).toBe('a')
  })

  it('keeps distinct mobiles even when personnel ids differ (dedupe is by mobile, not id)', () => {
    const result = dedupeByMobile([recipient('a', '09120000001'), recipient('b', '09120000002')])
    expect(result).toHaveLength(2)
  })

  it('is a no-op on an already-unique list', () => {
    const input = [recipient('a', '09120000001'), recipient('b', '09120000002'), recipient('c', '09120000003')]
    expect(dedupeByMobile(input)).toHaveLength(3)
  })
})
