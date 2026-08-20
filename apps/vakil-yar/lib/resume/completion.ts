// نوار درصد تکمیل پروفایل — فقط در پنل وکیل، نه صفحه‌ی عمومی (RESUME_SEO.md §نشان‌های اعتماد)
export type ProfileCompletionInput = {
  photoUrl: string | null
  bio: string | null
  city: string | null
  province: string | null
  licenseNumber: string | null
  barAssociation: string | null
  practiceStartYear: number | null
  contactPhone: string | null
  contactEmail: string | null
  serviceMethods: string[]
  specialtiesCount: number
  educationsCount: number
  workExperiencesCount: number
}

const CHECKS: Array<(p: ProfileCompletionInput) => boolean> = [
  (p) => !!p.photoUrl,
  (p) => !!p.bio,
  (p) => !!p.city,
  (p) => !!p.province,
  (p) => !!p.licenseNumber,
  (p) => !!p.barAssociation,
  (p) => !!p.practiceStartYear,
  (p) => !!p.contactPhone || !!p.contactEmail,
  (p) => p.serviceMethods.length > 0,
  (p) => p.specialtiesCount > 0,
  (p) => p.educationsCount > 0,
  (p) => p.workExperiencesCount > 0,
]

export function computeProfileCompletion(profile: ProfileCompletionInput): number {
  const done = CHECKS.filter((check) => check(profile)).length
  return Math.round((done / CHECKS.length) * 100)
}
