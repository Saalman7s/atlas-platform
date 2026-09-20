import { serviceMethodLabel } from '@/lib/resume/constants'
import type { ResumeProfile } from './types'

interface ContactListProps {
  profile: ResumeProfile
  className?: string
  itemClassName?: string
}

export function ContactList({ profile, className, itemClassName }: ContactListProps) {
  const line = itemClassName ?? undefined
  const hasAny = profile.officeAddress || profile.contactPhone || profile.contactEmail
  return (
    <div className={className ?? 'space-y-1 text-sm text-muted-foreground'}>
      {profile.serviceMethods.length > 0 && <p className={line}>نحوه‌ی ارائه: {profile.serviceMethods.map(serviceMethodLabel).join('، ')}</p>}
      {profile.officeAddress && <p className={line}>آدرس دفتر: {profile.officeAddress}</p>}
      {profile.workingHours && <p className={line}>ساعات کاری: {profile.workingHours}</p>}
      {profile.contactPhone && <p className={line}>تلفن: {profile.contactPhone}</p>}
      {profile.contactEmail && <p className={line}>ایمیل: {profile.contactEmail}</p>}
      {!hasAny && <p className={line}>هنوز اطلاعات تماسی ثبت نشده است.</p>}
    </div>
  )
}
