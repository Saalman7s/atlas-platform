// قالب ساده — تک‌ستونه، بدون رنگ زمینه، تایپوگرافی‌محور. بدون Card؛ جداکننده فقط خط.
import { ProfileHeader } from '../components/profile-header'
import { ResumeSection } from '../components/resume-section'
import { BioText } from '../components/bio-text'
import { EducationList } from '../components/education-list'
import { WorkExperienceList } from '../components/work-experience-list'
import { CredentialsList } from '../components/credentials-list'
import { ContactList } from '../components/contact-list'
import type { ResumeTemplateProps } from './types'

const DIVIDER = 'border-b border-border pb-6'

export function MinimalTemplate({ profile, roleKey }: ResumeTemplateProps) {
  const hasCredentials = profile.certifications.length > 0 || profile.publications.length > 0

  return (
    <div className="space-y-6">
      <div className={DIVIDER}>
        <ProfileHeader
          profile={profile}
          roleKey={roleKey}
          align="center"
          avatarClassName="relative flex size-24 items-center justify-center overflow-hidden rounded-full bg-transparent"
          headingClassName="text-2xl font-bold tracking-tight"
        />
      </div>

      {profile.bio && (
        <ResumeSection as="plain" title="درباره‌ی من" wrapperClassName={DIVIDER}>
          <BioText text={profile.bio} />
        </ResumeSection>
      )}

      {profile.educations.length > 0 && (
        <ResumeSection as="plain" title="تحصیلات" wrapperClassName={DIVIDER}>
          <EducationList educations={profile.educations} />
        </ResumeSection>
      )}

      {profile.workExperiences.length > 0 && (
        <ResumeSection as="plain" title="سوابق شغلی" wrapperClassName={DIVIDER}>
          <WorkExperienceList items={profile.workExperiences} />
        </ResumeSection>
      )}

      {hasCredentials && (
        <ResumeSection as="plain" title="دوره‌ها، گواهی‌نامه‌ها و مقالات" wrapperClassName={DIVIDER}>
          <CredentialsList certifications={profile.certifications} publications={profile.publications} />
        </ResumeSection>
      )}

      {profile.caseHighlights && (
        <ResumeSection as="plain" title="نمونه پرونده‌های موفق" wrapperClassName={DIVIDER}>
          <BioText text={profile.caseHighlights} />
        </ResumeSection>
      )}

      <ResumeSection as="plain" title="راه‌های ارتباط">
        <ContactList profile={profile} />
      </ResumeSection>
    </div>
  )
}
