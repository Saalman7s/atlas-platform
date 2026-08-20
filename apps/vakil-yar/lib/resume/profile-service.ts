// جریان تأیید رزومه — رجوع به docs/vakil-yar/features/RESUME_SEO.md.
// تصمیم S1-E: تأیید = انتشار فوری (بدون مرحله‌ی جدای APPROVED)، رد = بازگشت به DRAFT با
// rejectedReason (بدون وضعیت جداگانه‌ی «ردشده» — بار روانی منفی برای وکیل).
import { db, ProfileReviewAction, ProfileStatus } from '@/lib/db'
import { generateUniqueProfileSlug } from './slug'

const PROFILE_INCLUDE = {
  specialties: true,
  educations: true,
  workExperiences: true,
  certifications: true,
  publications: true,
  languages: true,
  associationMemberships: true,
} as const

export async function getOrCreateDraftProfile(userId: string, fullName: string) {
  const existing = await db.lawyerProfile.findUnique({
    where: { userId },
    include: PROFILE_INCLUDE,
  })
  if (existing) return existing

  const slug = await generateUniqueProfileSlug(fullName)
  return db.lawyerProfile.create({
    data: { userId, slug },
    include: PROFILE_INCLUDE,
  })
}

export class ProfileValidationError extends Error {}

/** حداقل فیلدهای لازم برای ارسال به بررسی — بقیه‌ی فیلدها اختیاری‌اند */
export async function submitProfileForReview(profileId: string) {
  const profile = await db.lawyerProfile.findUniqueOrThrow({
    where: { id: profileId },
    include: { specialties: true },
  })

  const missing: string[] = []
  if (!profile.licenseNumber) missing.push('شماره پروانه وکالت')
  if (!profile.city) missing.push('شهر')
  if (!profile.province) missing.push('استان')
  if (!profile.bio) missing.push('درباره‌ی من')
  if (profile.specialties.length === 0) missing.push('حداقل یک تخصص')
  if (missing.length > 0) {
    throw new ProfileValidationError(`تکمیل نشده: ${missing.join('، ')}`)
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.lawyerProfile.update({
      where: { id: profileId },
      data: { status: ProfileStatus.SUBMITTED, rejectedReason: null },
    })
    await tx.profileReviewLog.create({
      data: { profileId, action: ProfileReviewAction.SUBMITTED },
    })
    return updated
  })
}

/** ویرایش پروفایلِ منتشرشده تا ارسال مجدد دوباره تأیید نشود، منتشر نمی‌ماند */
export async function unpublishForEdit(profileId: string) {
  await db.lawyerProfile.updateMany({
    where: { id: profileId, status: ProfileStatus.PUBLISHED },
    data: { status: ProfileStatus.DRAFT },
  })
}

export async function approveProfile(profileId: string, reviewerUserId: string) {
  return db.$transaction(async (tx) => {
    const updated = await tx.lawyerProfile.update({
      where: { id: profileId },
      data: {
        status: ProfileStatus.PUBLISHED,
        publishedAt: new Date(),
        licenseVerified: true,
        rejectedReason: null,
      },
    })
    await tx.profileReviewLog.create({
      data: { profileId, action: ProfileReviewAction.APPROVED, reviewedByUserId: reviewerUserId },
    })
    return updated
  })
}

export async function rejectProfile(profileId: string, reviewerUserId: string, reason: string) {
  return db.$transaction(async (tx) => {
    const updated = await tx.lawyerProfile.update({
      where: { id: profileId },
      data: { status: ProfileStatus.DRAFT, rejectedReason: reason },
    })
    await tx.profileReviewLog.create({
      data: { profileId, action: ProfileReviewAction.REJECTED, reason, reviewedByUserId: reviewerUserId },
    })
    return updated
  })
}
