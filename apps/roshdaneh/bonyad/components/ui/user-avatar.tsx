// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/
import { cn } from '@/bonyad/lib/hosting/utils'

const COLOR_PALETTE = [
  'bg-blue-100 text-blue-700',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-cyan-100 text-cyan-700',
  'bg-orange-100 text-orange-700',
  'bg-teal-100 text-teal-700',
]

function getColorClass(name: string): string {
  if (!name) return COLOR_PALETTE[0]
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return COLOR_PALETTE[Math.abs(hash) % COLOR_PALETTE.length]
}

function getInitials(name: string): string {
  if (!name) return '؟'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

const SIZE_MAP = {
  xs: { container: 'size-6', text: 'text-[10px]', ring: 'size-2 ring-1', ringOffset: '-bottom-0.5 -end-0.5' },
  sm: { container: 'size-8', text: 'text-xs',     ring: 'size-2.5 ring-1', ringOffset: 'bottom-0 end-0' },
  md: { container: 'size-10', text: 'text-sm',    ring: 'size-3 ring-2',   ringOffset: 'bottom-0.5 end-0.5' },
  lg: { container: 'size-16', text: 'text-xl',    ring: 'size-3.5 ring-2', ringOffset: 'bottom-1 end-0' },
  xl: { container: 'size-[100px]', text: 'text-3xl', ring: 'size-4 ring-2', ringOffset: 'bottom-1 end-1' },
}

interface UserAvatarProps {
  name?: string | null
  image?: string | null
  size?: keyof typeof SIZE_MAP
  status?: 'online' | 'offline' | 'away' | null
  className?: string
  ringClassName?: string
}

const STATUS_COLOR = {
  online: 'bg-green-500',
  offline: 'bg-gray-400',
  away: 'bg-amber-400',
}

export function UserAvatar({
  name,
  image,
  size = 'md',
  status,
  className,
  ringClassName,
}: UserAvatarProps) {
  const s = SIZE_MAP[size]
  const colorClass = getColorClass(name ?? '')
  const initials = getInitials(name ?? '')

  return (
    <div className={cn('relative shrink-0', s.container, className)}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt={name ?? 'avatar'}
          className={cn('rounded-full object-cover w-full h-full', ringClassName)}
        />
      ) : (
        <div
          className={cn(
            'rounded-full w-full h-full flex items-center justify-center font-bold select-none',
            s.text,
            colorClass,
            ringClassName,
          )}
        >
          {initials}
        </div>
      )}

      {status && (
        <span
          className={cn(
            'absolute rounded-full ring-white',
            s.ring,
            s.ringOffset,
            STATUS_COLOR[status],
          )}
        />
      )}
    </div>
  )
}
