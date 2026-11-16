import { describe, expect, it, vi } from 'vitest'
import { isConflictMobileVerified, resolveMobileConflicts, IdentityMobileConflictError } from './mobile-conflict'
import type { Prisma } from '@prisma/etebar-client'

// --- isConflictMobileVerified (pure) ---

describe('isConflictMobileVerified', () => {
  it('تأییدشده: هر سه فیلد پر و mobileVerifiedNumber === mobile', () => {
    expect(isConflictMobileVerified({ mobile: '09120000001', mobileVerifiedAt: new Date(), mobileVerifiedNumber: '09120000001' })).toBe(true)
  })
  it('تأییدنشده: mobileVerifiedAt خالی', () => {
    expect(isConflictMobileVerified({ mobile: '09120000001', mobileVerifiedAt: null, mobileVerifiedNumber: '09120000001' })).toBe(false)
  })
  it('تأییدنشده: mobileVerifiedNumber با mobile برابر نیست', () => {
    expect(isConflictMobileVerified({ mobile: '09120000001', mobileVerifiedAt: new Date(), mobileVerifiedNumber: '09120000002' })).toBe(false)
  })
  it('تأییدنشده: mobile خالی', () => {
    expect(isConflictMobileVerified({ mobile: null, mobileVerifiedAt: new Date(), mobileVerifiedNumber: null })).toBe(false)
  })
})

// --- helpers برای ساخت tx mock ---

function makeTx(overrides: {
  conflictingPersonnel?: Record<string, unknown> | null
  conflictingShare?: { id: string } | null
  conflictingUser?: { id: string } | null
  updateFn?: ReturnType<typeof vi.fn>
} = {}): Prisma.TransactionClient {
  const updateFn = overrides.updateFn ?? vi.fn().mockResolvedValue({})
  return {
    personnel: {
      findFirst: vi.fn().mockResolvedValue(overrides.conflictingPersonnel ?? null),
      update: updateFn,
    },
    share: {
      findFirst: vi.fn().mockResolvedValue(overrides.conflictingShare ?? null),
    },
    user: {
      findFirst: vi.fn().mockResolvedValue(overrides.conflictingUser ?? null),
    },
  } as unknown as Prisma.TransactionClient
}

const BASE_PERSONNEL = {
  id: 'p-conflict',
  mobile: '09120000001',
  mobileVerifiedAt: null,
  mobileVerifiedNumber: null,
  membershipNumber: null,
  firstName: 'علی',
  lastName: 'محمدی',
  birthDate: new Date('1991-03-25T00:00:00.000Z'),
}

const BASE_INPUT = {
  organizationId: 'org-1',
  mobile: '09120000001',
}

// --- resolveMobileConflicts: بدون تداخل ---

describe('resolveMobileConflicts — بدون تداخل', () => {
  it('وقتی هیچ رکورد رقیبی نیست، هیچ update صدا زده نمی‌شود', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const tx = makeTx({ updateFn })
    await expect(resolveMobileConflicts(tx, BASE_INPUT)).resolves.toBeUndefined()
    expect(updateFn).not.toHaveBeenCalled()
  })
})

// --- resolveMobileConflicts: تداخل تأییدشده ---

describe('resolveMobileConflicts — تداخل تأییدشده', () => {
  it('رکورد رقیب مأیید‌شده → IdentityMobileConflictError', async () => {
    const tx = makeTx({
      conflictingPersonnel: { ...BASE_PERSONNEL, mobileVerifiedAt: new Date(), mobileVerifiedNumber: '09120000001' },
    })
    await expect(resolveMobileConflicts(tx, BASE_INPUT)).rejects.toBeInstanceOf(IdentityMobileConflictError)
  })
})

// --- resolveMobileConflicts: تداخل پیش‌پر ساده (بی‌ارزش) ---

describe('resolveMobileConflicts — پیش‌پر ساده', () => {
  it('رکورد رقیب بی‌سهم/بی‌عضویت/بی‌هم‌نام → mobile=null بی‌صدا، بدون NEEDS_REVIEW', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const tx = makeTx({ conflictingPersonnel: BASE_PERSONNEL, conflictingShare: null, updateFn })
    await resolveMobileConflicts(tx, BASE_INPUT)
    expect(updateFn).toHaveBeenCalledWith({
      where: { id: 'p-conflict' },
      data: { mobile: null },
    })
  })
})

// --- resolveMobileConflicts: محافظت — سهم ---

describe('resolveMobileConflicts — محافظت: سهم', () => {
  it('رکورد رقیب با سهم → mobile=null + NEEDS_REVIEW + identityReviewNote', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const tx = makeTx({ conflictingPersonnel: BASE_PERSONNEL, conflictingShare: { id: 'share-1' }, updateFn })
    await resolveMobileConflicts(tx, BASE_INPUT)
    const arg = updateFn.mock.calls[0][0] as { where: unknown; data: Record<string, unknown> }
    expect(arg.data.mobile).toBeNull()
    expect(arg.data.identityReviewStatus).toBe('NEEDS_REVIEW')
    expect(typeof arg.data.identityReviewNote).toBe('string')
    expect((arg.data.identityReviewNote as string)).toContain('سهم ثبت‌شده')
  })
})

// --- resolveMobileConflicts: محافظت — شماره عضویت ---

describe('resolveMobileConflicts — محافظت: شماره عضویت', () => {
  it('رکورد رقیب با membershipNumber → mobile=null + NEEDS_REVIEW', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const tx = makeTx({ conflictingPersonnel: { ...BASE_PERSONNEL, membershipNumber: '00077' }, conflictingShare: null, updateFn })
    await resolveMobileConflicts(tx, BASE_INPUT)
    const arg = updateFn.mock.calls[0][0] as { where: unknown; data: Record<string, unknown> }
    expect(arg.data.identityReviewStatus).toBe('NEEDS_REVIEW')
    expect((arg.data.identityReviewNote as string)).toContain('شماره عضویت 00077')
  })
})

// --- resolveMobileConflicts: محافظت — نام+تاریخ تولد یکسان ---

describe('resolveMobileConflicts — محافظت: هم‌نام هم‌تاریخ', () => {
  it('رکورد رقیب با نام و تاریخ تولد یکسان ثبت‌نام‌کننده → NEEDS_REVIEW', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const tx = makeTx({ conflictingPersonnel: BASE_PERSONNEL, conflictingShare: null, updateFn })
    await resolveMobileConflicts(tx, { ...BASE_INPUT, registrantFirstName: 'علی', registrantLastName: 'محمدی', registrantBirthDate: new Date('1991-03-25T00:00:00.000Z') })
    const arg = updateFn.mock.calls[0][0] as { where: unknown; data: Record<string, unknown> }
    expect(arg.data.identityReviewStatus).toBe('NEEDS_REVIEW')
    expect((arg.data.identityReviewNote as string)).toContain('نام و تاریخ تولد یکسان')
  })

  it('تاریخ تولد یکسان ولی نام متفاوت → پاک بی‌صدا (بدون NEEDS_REVIEW)', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const tx = makeTx({ conflictingPersonnel: BASE_PERSONNEL, conflictingShare: null, updateFn })
    await resolveMobileConflicts(tx, { ...BASE_INPUT, registrantFirstName: 'حسن', registrantLastName: 'محمدی', registrantBirthDate: new Date('1991-03-25T00:00:00.000Z') })
    expect(updateFn).toHaveBeenCalledWith({ where: { id: 'p-conflict' }, data: { mobile: null } })
  })

  it('نام یکسان ولی تاریخ تولد متفاوت → پاک بی‌صدا', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const tx = makeTx({ conflictingPersonnel: BASE_PERSONNEL, conflictingShare: null, updateFn })
    await resolveMobileConflicts(tx, { ...BASE_INPUT, registrantFirstName: 'علی', registrantLastName: 'محمدی', registrantBirthDate: new Date('1992-01-01T00:00:00.000Z') })
    expect(updateFn).toHaveBeenCalledWith({ where: { id: 'p-conflict' }, data: { mobile: null } })
  })

  it('ثبت‌نام‌کننده بی‌نام → هم‌نامِ هم‌تاریخ نمی‌شود (پاک بی‌صدا)', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const tx = makeTx({ conflictingPersonnel: BASE_PERSONNEL, conflictingShare: null, updateFn })
    await resolveMobileConflicts(tx, { ...BASE_INPUT, registrantFirstName: null, registrantLastName: null, registrantBirthDate: new Date('1991-03-25T00:00:00.000Z') })
    expect(updateFn).toHaveBeenCalledWith({ where: { id: 'p-conflict' }, data: { mobile: null } })
  })
})

// --- resolveMobileConflicts: تداخل User ---

describe('resolveMobileConflicts — تداخل User', () => {
  it('شماره روی User دیگر → IdentityMobileConflictError', async () => {
    const tx = makeTx({ conflictingPersonnel: null, conflictingUser: { id: 'user-2' } })
    await expect(resolveMobileConflicts(tx, BASE_INPUT)).rejects.toBeInstanceOf(IdentityMobileConflictError)
  })
})

// --- signup ادامه می‌یابد حتی با NEEDS_REVIEW ---

describe('resolveMobileConflicts — ثبت‌نام ادامه می‌یابد', () => {
  it('رکورد محافظت‌شده → update کامل می‌شود (بدون throw) و signup ادامه می‌یابد', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const tx = makeTx({ conflictingPersonnel: { ...BASE_PERSONNEL, membershipNumber: '00077' }, conflictingShare: { id: 'share-1' }, updateFn })
    await expect(resolveMobileConflicts(tx, BASE_INPUT)).resolves.toBeUndefined()
    expect(updateFn).toHaveBeenCalledOnce()
  })
})
