// GET/PUT پروفایل رزومه‌ی کاربر جاری — هر سه نقش می‌توانند رزومه داشته باشند
// (بدون گیت تنانتی/tier طبق RESUME_SEO.md). رجوع به docs/vakil-yar/features/RESUME_SEO.md.
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/current-user'
import { db, ProfileStatus } from '@/lib/db'
import { getOrCreateDraftProfile, unpublishForEdit, hasContentChanged } from '@/lib/resume/profile-service'
import { resumeProfileSchema } from '@/lib/validations/resume'

const PROFILE_INCLUDE = {
  specialties: true,
  educations: true,
  workExperiences: true,
  certifications: true,
  publications: true,
  languages: true,
  associationMemberships: true,
} as const

export async function GET() {
  try {
    const user = await requireAuth()
    const profile = await getOrCreateDraftProfile(user.id, user.name)
    return NextResponse.json({ success: true, data: profile })
  } catch (error) {
    console.error('Resume profile GET error:', error)
    return NextResponse.json({ success: false, error: 'خطا در دریافت پروفایل' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await req.json()
    const parsed = resumeProfileSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
    }
    const input = parsed.data

    const existing = await getOrCreateDraftProfile(user.id, user.name)
    if (existing.status === ProfileStatus.SUBMITTED) {
      return NextResponse.json(
        { success: false, error: 'رزومه در صف بررسی است و قابل ویرایش نیست' },
        { status: 409 }
      )
    }

    // فقط تغییر فیلدهای محتوایی باعث خروج از انتشار می‌شود (S1-E). تعویض صرف templateKey
    // (ظاهری، یکی از قالب‌های آماده‌ی خودمان) نباید صفحه‌ی ایندکس‌شده‌ی عمومی را ۴۰۴ کند و
    // نباید بار بازبینی بی‌دلیل روی مدیر بگذارد — رجوع به COSMETIC_PROFILE_FIELDS.
    const willUnpublish = existing.status === ProfileStatus.PUBLISHED && hasContentChanged(existing, input)
    if (willUnpublish) await unpublishForEdit(existing.id)

    const profile = await db.$transaction(async (tx) => {
      await tx.lawyerProfile.update({
        where: { id: existing.id },
        data: {
          bio: input.bio || null,
          photoUrl: input.photoUrl || null,
          city: input.city || null,
          province: input.province || null,
          barAssociation: input.barAssociation || null,
          licenseNumber: input.licenseNumber || null,
          practiceStartYear: input.practiceStartYear ?? null,
          serviceMethods: input.serviceMethods,
          officeAddress: input.officeAddress || null,
          officeMapUrl: input.officeMapUrl || null,
          workingHours: input.workingHours || null,
          contactPhone: input.contactPhone || null,
          contactEmail: input.contactEmail || null,
          caseHighlights: input.caseHighlights || null,
          templateKey: input.templateKey,
          specialties: { set: input.specialtyIds.map((id) => ({ id })) },
        },
      })

      // فهرست‌های فرزند: جایگزینی کامل — ساده‌ترین و امن‌ترین الگو برای فرم‌های چندردیفی
      await tx.lawyerEducation.deleteMany({ where: { profileId: existing.id } })
      if (input.educations.length > 0) {
        await tx.lawyerEducation.createMany({
          data: input.educations.map((e) => ({
            profileId: existing.id,
            degree: e.degree,
            fieldOfStudy: e.fieldOfStudy || null,
            institution: e.institution,
            graduationYear: e.graduationYear ?? null,
          })),
        })
      }

      await tx.lawyerWorkExperience.deleteMany({ where: { profileId: existing.id } })
      if (input.workExperiences.length > 0) {
        await tx.lawyerWorkExperience.createMany({
          data: input.workExperiences.map((w) => ({
            profileId: existing.id,
            title: w.title,
            organization: w.organization,
            startYear: w.startYear ?? null,
            endYear: w.endYear ?? null,
            description: w.description || null,
          })),
        })
      }

      await tx.lawyerCertification.deleteMany({ where: { profileId: existing.id } })
      if (input.certifications.length > 0) {
        await tx.lawyerCertification.createMany({
          data: input.certifications.map((c) => ({
            profileId: existing.id,
            title: c.title,
            issuer: c.issuer || null,
            year: c.year ?? null,
          })),
        })
      }

      await tx.lawyerPublication.deleteMany({ where: { profileId: existing.id } })
      if (input.publications.length > 0) {
        await tx.lawyerPublication.createMany({
          data: input.publications.map((p) => ({
            profileId: existing.id,
            title: p.title,
            url: p.url || null,
            year: p.year ?? null,
          })),
        })
      }

      await tx.lawyerLanguage.deleteMany({ where: { profileId: existing.id } })
      if (input.languages.length > 0) {
        await tx.lawyerLanguage.createMany({
          data: input.languages.map((l) => ({ profileId: existing.id, name: l.name, level: l.level || null })),
        })
      }

      await tx.lawyerAssociationMembership.deleteMany({ where: { profileId: existing.id } })
      if (input.associationMemberships.length > 0) {
        await tx.lawyerAssociationMembership.createMany({
          data: input.associationMemberships.map((a) => ({ profileId: existing.id, name: a.name, role: a.role || null })),
        })
      }

      return tx.lawyerProfile.findUniqueOrThrow({ where: { id: existing.id }, include: PROFILE_INCLUDE })
    })

    return NextResponse.json({ success: true, data: profile, wasUnpublished: willUnpublish })
  } catch (error) {
    console.error('Resume profile PUT error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ذخیره‌ی پروفایل' }, { status: 500 })
  }
}
