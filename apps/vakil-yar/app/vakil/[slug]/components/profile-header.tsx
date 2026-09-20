// بلوک هویتی — آواتار + نام (h1) + سطح/شهر + نشان تأیید + تخصص‌ها. هر چهار قالب دقیقاً
// همین ترکیب را رندر می‌کنند؛ فقط چیدمان (وسط‌چین در بالای صفحه / داخل نوار کناری) و
// کلاس‌ها فرق دارد.
import { ProfileAvatar } from './profile-avatar'
import { ProfileNameBlock } from './profile-name-block'
import { SpecialtyBadges } from './specialty-badges'
import type { ResumeProfile } from './types'

interface ProfileHeaderProps {
  profile: ResumeProfile
  roleKey: string
  align?: 'center' | 'start'
  wrapperClassName?: string
  avatarClassName?: string
  avatarIconClassName?: string
  nameClassName?: string
  headingClassName?: string
  subtitleClassName?: string
}

export function ProfileHeader({
  profile,
  roleKey,
  align = 'center',
  wrapperClassName,
  avatarClassName,
  avatarIconClassName,
  nameClassName,
  headingClassName,
  subtitleClassName,
}: ProfileHeaderProps) {
  return (
    <div className={wrapperClassName ?? 'flex flex-col items-center gap-4'}>
      <ProfileAvatar photoUrl={profile.photoUrl} name={profile.user.fullName} className={avatarClassName} iconClassName={avatarIconClassName} />
      <ProfileNameBlock
        fullName={profile.user.fullName}
        roleKey={roleKey}
        city={profile.city}
        licenseVerified={profile.licenseVerified}
        align={align}
        className={nameClassName}
        headingClassName={headingClassName}
        subtitleClassName={subtitleClassName}
      />
      <SpecialtyBadges specialties={profile.specialties} justify={align} />
    </div>
  )
}
