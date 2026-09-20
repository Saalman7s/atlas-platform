// نوع مشترک پروفایل عمومی — بین page.tsx، کامپوننت‌های بخش و چهار قالب.
// فیلدهای هر رابطه عمداً با Pick محدود به همان چیزی شده‌اند که این کامپوننت‌ها واقعاً
// می‌خوانند (هم‌خوان با آنچه page.tsx قبلاً نمایش می‌داد) — همین باعث می‌شود
// app/dashboard/resume بتواند برای پیش‌نمایش زنده، بدون شیء کامل Prisma (createdAt/
// profileId و…)، یک آبجکت سبک بسازد. صفحه‌ی عمومی همچنان شیء کامل واقعی را پاس می‌دهد؛
// چون سوپرست هر Pick است، سازگار می‌ماند.
import type {
  LawyerCertification,
  LawyerEducation,
  LawyerProfile,
  LawyerPublication,
  LawyerWorkExperience,
  Specialty,
  User,
} from '@/lib/db'

// نوع‌های سبک هر آیتم — کامپوننت‌های لیست (education-list.tsx و…) هم دقیقاً همین
// Pick را می‌گیرند، نه تایپ کامل Prisma را؛ وگرنه پیش‌نمایش داشبورد (که این آیتم‌ها را
// از فیلدهای فرم، بدون profileId/createdAt، می‌سازد) با آن‌ها جفت نمی‌شد.
export type SpecialtyItem = Pick<Specialty, 'id' | 'label'>
export type EducationItem = Pick<LawyerEducation, 'id' | 'degree' | 'fieldOfStudy' | 'institution' | 'graduationYear'>
export type WorkExperienceItem = Pick<LawyerWorkExperience, 'id' | 'title' | 'organization' | 'startYear' | 'endYear'>
export type CertificationItem = Pick<LawyerCertification, 'id' | 'title' | 'issuer'>
export type PublicationItem = Pick<LawyerPublication, 'id' | 'title'>

export type ResumeProfile = LawyerProfile & {
  user: Pick<User, 'fullName'>
  specialties: SpecialtyItem[]
  educations: EducationItem[]
  workExperiences: WorkExperienceItem[]
  certifications: CertificationItem[]
  publications: PublicationItem[]
}
