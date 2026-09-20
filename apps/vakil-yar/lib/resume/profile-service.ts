// جریان تأیید رزومه — رجوع به docs/vakil-yar/features/RESUME_SEO.md.
// تصمیم S1-E: تأیید = انتشار فوری (بدون مرحله‌ی جدای APPROVED)، رد = بازگشت به DRAFT با
// rejectedReason (بدون وضعیت جداگانه‌ی «ردشده» — بار روانی منفی برای وکیل).
import { db, ProfileReviewAction, ProfileStatus, type Prisma } from '@/lib/db'
import { generateUniqueProfileSlug } from './slug'
import type { ResumeProfileInput } from '@/lib/validations/resume'

const PROFILE_INCLUDE = {
  specialties: true,
  educations: true,
  workExperiences: true,
  certifications: true,
  publications: true,
  languages: true,
  associationMemberships: true,
} as const

type ProfileWithRelations = Prisma.LawyerProfileGetPayload<{ include: typeof PROFILE_INCLUDE }>

// فیلدهای «ظاهری» فرم رزومه — تغییرشان فقط نمای صفحه‌ی عمومی را عوض می‌کند، نه محتوایی که
// مدیر تأیید کرده. در حال حاضر فقط templateKey این‌طور است (یکی از قالب‌های آماده‌ی خودمان،
// رجوع به docs/vakil-yar/features/resume-templates-and-content.md بخش الف). فیلدهای دیگر
// که به این لیست اضافه شوند باید واقعاً «ظاهر» باشند، نه محتوا — وگرنه رفتار S1-E می‌شکند.
export const COSMETIC_PROFILE_FIELDS = ['templateKey'] as const

/**
 * آیا ویرایش فرم شامل تغییر در فیلدهای «محتوایی» (غیر ظاهری) است؟
 * فقط در این حالت پروفایل منتشرشده باید از انتشار خارج شود (S1-E). تعویض صرف templateKey
 * (رنگ/چیدمان قالب) نباید صفحه‌ی ایندکس‌شده‌ی عمومی را ۴۰۴ کند و نباید بار بازبینی بی‌دلیل
 * روی مدیر بگذارد — چیزی که او تأیید کرده (بیو، تخصص، پروانه، سوابق و…) عوض نشده است.
 */
export function hasContentChanged(existing: ProfileWithRelations, input: ResumeProfileInput): boolean {
  const sortedIds = (ids: string[]) => [...ids].sort()

  const existingContent = {
    bio: existing.bio,
    photoUrl: existing.photoUrl,
    city: existing.city,
    province: existing.province,
    barAssociation: existing.barAssociation,
    licenseNumber: existing.licenseNumber,
    practiceStartYear: existing.practiceStartYear,
    serviceMethods: [...existing.serviceMethods].sort(),
    officeAddress: existing.officeAddress,
    officeMapUrl: existing.officeMapUrl,
    workingHours: existing.workingHours,
    contactPhone: existing.contactPhone,
    contactEmail: existing.contactEmail,
    caseHighlights: existing.caseHighlights,
    specialtyIds: sortedIds(existing.specialties.map((s) => s.id)),
    educations: existing.educations.map((e) => ({
      degree: e.degree,
      fieldOfStudy: e.fieldOfStudy,
      institution: e.institution,
      graduationYear: e.graduationYear,
    })),
    workExperiences: existing.workExperiences.map((w) => ({
      title: w.title,
      organization: w.organization,
      startYear: w.startYear,
      endYear: w.endYear,
      description: w.description,
    })),
    certifications: existing.certifications.map((c) => ({ title: c.title, issuer: c.issuer, year: c.year })),
    publications: existing.publications.map((p) => ({ title: p.title, url: p.url, year: p.year })),
    languages: existing.languages.map((l) => ({ name: l.name, level: l.level })),
    associationMemberships: existing.associationMemberships.map((a) => ({ name: a.name, role: a.role })),
  }

  const inputContent = {
    bio: input.bio || null,
    photoUrl: input.photoUrl || null,
    city: input.city || null,
    province: input.province || null,
    barAssociation: input.barAssociation || null,
    licenseNumber: input.licenseNumber || null,
    practiceStartYear: input.practiceStartYear ?? null,
    serviceMethods: [...input.serviceMethods].sort(),
    officeAddress: input.officeAddress || null,
    officeMapUrl: input.officeMapUrl || null,
    workingHours: input.workingHours || null,
    contactPhone: input.contactPhone || null,
    contactEmail: input.contactEmail || null,
    caseHighlights: input.caseHighlights || null,
    specialtyIds: sortedIds(input.specialtyIds),
    educations: input.educations.map((e) => ({
      degree: e.degree,
      fieldOfStudy: e.fieldOfStudy || null,
      institution: e.institution,
      graduationYear: e.graduationYear ?? null,
    })),
    workExperiences: input.workExperiences.map((w) => ({
      title: w.title,
      organization: w.organization,
      startYear: w.startYear ?? null,
      endYear: w.endYear ?? null,
      description: w.description || null,
    })),
    certifications: input.certifications.map((c) => ({ title: c.title, issuer: c.issuer || null, year: c.year ?? null })),
    publications: input.publications.map((p) => ({ title: p.title, url: p.url || null, year: p.year ?? null })),
    languages: input.languages.map((l) => ({ name: l.name, level: l.level || null })),
    associationMemberships: input.associationMemberships.map((a) => ({ name: a.name, role: a.role || null })),
  }

  return JSON.stringify(existingContent) !== JSON.stringify(inputContent)
}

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
