import { UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PersonnelAvatarProps {
  className?: string
  iconClassName?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

const sizeMap = {
  sm: { wrapper: 'size-8', icon: 'size-4' },
  md: { wrapper: 'size-10', icon: 'size-5' },
  lg: { wrapper: 'size-16', icon: 'size-8' },
  xl: { wrapper: 'size-[100px]', icon: 'size-12' },
}

export function PersonnelAvatar({ size = 'md', className, iconClassName }: PersonnelAvatarProps) {
  const s = sizeMap[size]
  return (
    <div className={cn('rounded-full bg-primary/10 flex items-center justify-center shrink-0', s.wrapper, className)}>
      <UserRound className={cn('text-primary', s.icon, iconClassName)} />
    </div>
  )
}
