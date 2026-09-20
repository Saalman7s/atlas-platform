// تنها h1 صفحه‌ی عمومی رزومه — دقیقاً همین‌جا و فقط همین‌جا رندر می‌شود. هر چهار قالب از
// همین کامپوننت استفاده می‌کنند تا h1 در همه‌شان دقیقاً یکی و برابر نام وکیل بماند
// (معیار پذیرش الف-۵).
import { Badge, KeenIcon } from '@atlas/ui'
import { lawyerLevelLabel } from '@/lib/resume/constants'

interface ProfileNameBlockProps {
  fullName: string
  roleKey: string
  city: string | null
  licenseVerified: boolean
  align?: 'center' | 'start'
  className?: string
  headingClassName?: string
  subtitleClassName?: string
}

export function ProfileNameBlock({
  fullName,
  roleKey,
  city,
  licenseVerified,
  align = 'center',
  className,
  headingClassName,
  subtitleClassName,
}: ProfileNameBlockProps) {
  return (
    <div className={className ?? (align === 'center' ? 'text-center' : 'text-start')}>
      <h1 className={headingClassName ?? 'text-xl font-semibold'}>{fullName}</h1>
      <p className={subtitleClassName ?? 'text-sm text-muted-foreground'}>
        {lawyerLevelLabel(roleKey)} {city ? `— ${city}` : ''}
      </p>
      {licenseVerified && (
        <Badge variant="success" className="mt-2 gap-1.5">
          <KeenIcon icon="verify" className="text-sm" />
          پروانه‌ی تأییدشده
        </Badge>
      )}
    </div>
  )
}
