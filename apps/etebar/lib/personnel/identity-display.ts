import type { IdentityStatus } from '@/lib/identity/status'

/** مقادیر فیلتر «احراز هویت» در لیست پرسنل/سهامداران (IDENTITY_VERIFICATION.md §۷.۷) */
export const IDENTITY_FILTER_VALUES: readonly IdentityStatus[] = ['VERIFIED', 'UNVERIFIED', 'NEEDS_REVIEW']

export const IDENTITY_BADGE_VARIANT: Record<IdentityStatus, 'success' | 'secondary' | 'warning'> = {
  VERIFIED: 'success',
  UNVERIFIED: 'secondary',
  NEEDS_REVIEW: 'warning',
}

/**
 * فیلتر «احراز هویت» → شرط Prisma. چون وضعیت محاسبه‌شده است نه یک ستون، هر مقدار به شرط معادلش
 * روی فیلدهای snapshot ترجمه می‌شود (هم‌خوان با `getIdentityStatus`، §۶.۳).
 *
 * عمداً از `NOT` به‌جای `OR` برای حالت UNVERIFIED استفاده شده — کلید `where.OR` قبلاً برای
 * جست‌وجوی متنی (`buildPersonFieldsOr`) در `route.ts` با spread استفاده می‌شود؛ یک `OR` دوم
 * در همان سطح، `OR` جست‌وجو را بی‌صدا بازنویسی و فیلتر جست‌وجو را خراب می‌کرد.
 */
export function identityFilterWhere(value: string | null | undefined) {
  if (value === 'NEEDS_REVIEW') return { identityReviewStatus: 'NEEDS_REVIEW' as const }
  if (value === 'VERIFIED') {
    return {
      identityReviewStatus: { not: 'NEEDS_REVIEW' as const },
      identityVerifiedAt: { not: null },
      mobileVerifiedAt: { not: null },
    }
  }
  if (value === 'UNVERIFIED') {
    return {
      identityReviewStatus: { not: 'NEEDS_REVIEW' as const },
      NOT: { identityVerifiedAt: { not: null }, mobileVerifiedAt: { not: null } },
    }
  }
  return {}
}
