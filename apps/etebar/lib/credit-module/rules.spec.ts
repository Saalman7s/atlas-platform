import { describe, expect, it } from 'vitest'
import { isCreditLockedFor, landingCreditAction } from './rules'

describe('isCreditLockedFor — کلید «سامانه اعتبار» (PACK.md §۲ بند ۲)', () => {
  describe('enabled = true ⇒ هیچ نقشی قفل نیست', () => {
    it.each(['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'PERSONNEL', 'SUPPLIER', 'ORGANIZATION_ADMIN'])(
      'role=%s → false',
      (role) => {
        expect(isCreditLockedFor(role, true)).toBe(false)
      },
    )
  })

  describe('enabled = false ⇒ فقط SUPER_ADMIN باز است', () => {
    it('SUPER_ADMIN → false (باز)', () => {
      expect(isCreditLockedFor('SUPER_ADMIN', false)).toBe(false)
    })

    it.each(['ADMIN', 'OPERATOR', 'PERSONNEL', 'SUPPLIER', 'ORGANIZATION_ADMIN'])(
      'role=%s → true (قفل)',
      (role) => {
        expect(isCreditLockedFor(role, false)).toBe(true)
      },
    )
  })
})

describe('landingCreditAction — ماشین حالت دکمهٔ سوم هیرو (PACK.md §۴)', () => {
  it('۱. APPROVED دارد و availableCredit > 0 → PURCHASE', () => {
    expect(
      landingCreditAction({ latestApprovedExists: true, availableCredit: 500_000, hasOpenRequest: false }),
    ).toBe('PURCHASE')
  })

  it('۲. APPROVED دارد و availableCredit === 0 (مرز) → INSTALLMENTS', () => {
    expect(
      landingCreditAction({ latestApprovedExists: true, availableCredit: 0, hasOpenRequest: false }),
    ).toBe('INSTALLMENTS')
  })

  it('۲ب. APPROVED دارد و availableCredit < 0 → INSTALLMENTS', () => {
    expect(
      landingCreditAction({ latestApprovedExists: true, availableCredit: -10_000, hasOpenRequest: false }),
    ).toBe('INSTALLMENTS')
  })

  it('۳. APPROVED ندارد ولی PENDING/FINANCIAL_REVIEW باز دارد → FOLLOW_UP', () => {
    expect(
      landingCreditAction({ latestApprovedExists: false, availableCredit: 0, hasOpenRequest: true }),
    ).toBe('FOLLOW_UP')
  })

  it('۴. هیچ درخواستی ندارد (یا فقط REJECTED/CANCELLED) → REQUEST', () => {
    expect(
      landingCreditAction({ latestApprovedExists: false, availableCredit: 0, hasOpenRequest: false }),
    ).toBe('REQUEST')
  })

  it('اولویت APPROVED بر hasOpenRequest: APPROVED دارد و باز هم یک PENDING دیگر دارد → بر اساس availableCredit', () => {
    expect(
      landingCreditAction({ latestApprovedExists: true, availableCredit: 100, hasOpenRequest: true }),
    ).toBe('PURCHASE')
  })
})
