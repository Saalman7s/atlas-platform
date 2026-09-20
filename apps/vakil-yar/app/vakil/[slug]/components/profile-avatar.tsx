// آواتار پروفایل — عکس یا آیکون جایگزین. عکس از مسیر عمومی
// /api/public/files/lawyer-photos/... می‌آید (رفع اخیر) — این کامپوننت فقط رندر می‌کند،
// به مسیر دست نمی‌زند.
import Image from 'next/image'
import { KeenIcon } from '@atlas/ui'

interface ProfileAvatarProps {
  photoUrl: string | null
  name: string
  className?: string
  iconClassName?: string
}

export function ProfileAvatar({ photoUrl, name, className, iconClassName }: ProfileAvatarProps) {
  return (
    <div className={className ?? 'relative flex size-28 items-center justify-center overflow-hidden rounded-full border bg-muted'}>
      {photoUrl ? (
        <Image src={photoUrl} alt={name} fill className="object-cover" />
      ) : (
        <KeenIcon icon="user" className={iconClassName ?? 'text-4xl text-muted-foreground'} />
      )}
    </div>
  )
}
