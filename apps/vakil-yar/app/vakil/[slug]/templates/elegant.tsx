// قالب شکیل — دو‌ستونه با تیتر طلایی، هم‌خانواده‌ی بصری سربرگ S1-J و صفحه‌ی فرود.
// رنگ‌ها همیشه از config/branding.ts می‌آیند، هرگز هاردکد نمی‌شوند.
import { Card, CardContent } from '@atlas/ui'
import { branding } from '@/config/branding'
import { ProfileHeader } from '../components/profile-header'
import { ResumeSection } from '../components/resume-section'
import { BioText } from '../components/bio-text'
import { EducationList } from '../components/education-list'
import { WorkExperienceList } from '../components/work-experience-list'
import { CredentialsList } from '../components/credentials-list'
import { ContactList } from '../components/contact-list'
import type { ResumeTemplateProps } from './types'

export function ElegantTemplate({ profile, roleKey }: ResumeTemplateProps) {
  const hasCredentials = profile.certifications.length > 0 || profile.publications.length > 0
  const gold = branding.colors.gold
  const headingStyle = { color: gold }

  return (
    <div className="grid gap-5 md:grid-cols-[280px_1fr] md:items-start">
      <aside className="space-y-5 md:sticky md:top-5">
        <Card className="border-2" style={{ borderColor: gold }}>
          <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
            <ProfileHeader
              profile={profile}
              roleKey={roleKey}
              align="center"
              headingClassName="text-xl font-semibold"
              subtitleClassName="text-sm"
              nameClassName="text-center"
            />
          </CardContent>
        </Card>
        <ResumeSection
          title="راه‌های ارتباط"
          headingStyle={headingStyle}
          wrapperClassName="border-t-2"
          wrapperStyle={{ borderTopColor: gold }}
        >
          <ContactList profile={profile} />
        </ResumeSection>
      </aside>

      <div className="space-y-5">
        {profile.bio && (
          <ResumeSection title="درباره‌ی من" headingStyle={headingStyle} wrapperClassName="border-t-2" wrapperStyle={{ borderTopColor: gold }}>
            <BioText text={profile.bio} />
          </ResumeSection>
        )}

        {profile.educations.length > 0 && (
          <ResumeSection title="تحصیلات" headingStyle={headingStyle} wrapperClassName="border-t-2" wrapperStyle={{ borderTopColor: gold }}>
            <EducationList educations={profile.educations} />
          </ResumeSection>
        )}

        {profile.workExperiences.length > 0 && (
          <ResumeSection title="سوابق شغلی" headingStyle={headingStyle} wrapperClassName="border-t-2" wrapperStyle={{ borderTopColor: gold }}>
            <WorkExperienceList items={profile.workExperiences} />
          </ResumeSection>
        )}

        {hasCredentials && (
          <ResumeSection
            title="دوره‌ها، گواهی‌نامه‌ها و مقالات"
            headingStyle={headingStyle}
            wrapperClassName="border-t-2"
            wrapperStyle={{ borderTopColor: gold }}
          >
            <CredentialsList certifications={profile.certifications} publications={profile.publications} />
          </ResumeSection>
        )}

        {profile.caseHighlights && (
          <ResumeSection
            title="نمونه پرونده‌های موفق"
            headingStyle={headingStyle}
            wrapperClassName="border-t-2"
            wrapperStyle={{ borderTopColor: gold }}
          >
            <BioText text={profile.caseHighlights} />
          </ResumeSection>
        )}
      </div>
    </div>
  )
}
