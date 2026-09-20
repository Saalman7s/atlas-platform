// این صفحه جزو «ردپای» ماژول resume است، نه هسته — Next.js صفحات را فقط از app/
// می‌خواند. حذف ثبت resumeModule از lib/modules/registry.ts این فایل را نمی‌شکند
// (مستقل به requireAuth/lib/resume متکی است)، فقط دیگر در منو ظاهر نمی‌شود.
import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'
import { getOrCreateDraftProfile } from '@/lib/resume/profile-service'
import { computeProfileCompletion } from '@/lib/resume/completion'
import { ResumeForm } from './components/resume-form'

export default async function ResumeEditorPage() {
  const user = await requireAuth()
  const [profile, specialties] = await Promise.all([
    getOrCreateDraftProfile(user.id, user.name),
    db.specialty.findMany({ orderBy: { label: 'asc' } }),
  ])

  const completion = computeProfileCompletion({
    photoUrl: profile.photoUrl,
    bio: profile.bio,
    city: profile.city,
    province: profile.province,
    licenseNumber: profile.licenseNumber,
    barAssociation: profile.barAssociation,
    practiceStartYear: profile.practiceStartYear,
    contactPhone: profile.contactPhone,
    contactEmail: profile.contactEmail,
    serviceMethods: profile.serviceMethods,
    specialtiesCount: profile.specialties.length,
    educationsCount: profile.educations.length,
    workExperiencesCount: profile.workExperiences.length,
  })

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>رزومه‌ی عمومی من</ToolbarTitle>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="py-5">
        <ResumeForm
          profile={profile}
          specialties={specialties}
          completion={completion}
          userFullName={user.name}
          roleKey={user.roleKey ?? 'INDEPENDENT'}
        />
      </Container>
    </>
  )
}
