// قالب مدرن — دو‌ستونه با نوار کناری (عکس + اطلاعات تماس)، محتوای اصلی در ستون بزرگ.
import { Card, CardContent } from '@atlas/ui'
import { ProfileHeader } from '../components/profile-header'
import { ResumeSection } from '../components/resume-section'
import { BioText } from '../components/bio-text'
import { EducationList } from '../components/education-list'
import { WorkExperienceList } from '../components/work-experience-list'
import { CredentialsList } from '../components/credentials-list'
import { ContactList } from '../components/contact-list'
import type { ResumeTemplateProps } from './types'

export function ModernTemplate({ profile, roleKey }: ResumeTemplateProps) {
  const hasCredentials = profile.certifications.length > 0 || profile.publications.length > 0

  return (
    <div className="grid gap-5 md:grid-cols-[280px_1fr] md:items-start">
      <aside className="space-y-5 md:sticky md:top-5">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
            <ProfileHeader profile={profile} roleKey={roleKey} align="center" />
          </CardContent>
        </Card>
        <ResumeSection title="راه‌های ارتباط">
          <ContactList profile={profile} />
        </ResumeSection>
      </aside>

      <div className="space-y-5">
        {profile.bio && (
          <ResumeSection title="درباره‌ی من">
            <BioText text={profile.bio} />
          </ResumeSection>
        )}

        {profile.educations.length > 0 && (
          <ResumeSection title="تحصیلات">
            <EducationList educations={profile.educations} />
          </ResumeSection>
        )}

        {profile.workExperiences.length > 0 && (
          <ResumeSection title="سوابق شغلی">
            <WorkExperienceList items={profile.workExperiences} />
          </ResumeSection>
        )}

        {hasCredentials && (
          <ResumeSection title="دوره‌ها، گواهی‌نامه‌ها و مقالات">
            <CredentialsList certifications={profile.certifications} publications={profile.publications} />
          </ResumeSection>
        )}

        {profile.caseHighlights && (
          <ResumeSection title="نمونه پرونده‌های موفق">
            <BioText text={profile.caseHighlights} />
          </ResumeSection>
        )}
      </div>
    </div>
  )
}
