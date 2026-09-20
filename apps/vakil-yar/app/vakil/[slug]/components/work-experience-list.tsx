import type { WorkExperienceItem } from './types'

interface WorkExperienceListProps {
  items: WorkExperienceItem[]
  className?: string
  itemClassName?: string
}

export function WorkExperienceList({ items, className, itemClassName }: WorkExperienceListProps) {
  return (
    <div className={className ?? 'space-y-2'}>
      {items.map((w) => (
        <p key={w.id} className={itemClassName ?? 'text-sm text-muted-foreground'}>
          {w.title} — {w.organization} {w.startYear ? `(${w.startYear}–${w.endYear || 'اکنون'})` : ''}
        </p>
      ))}
    </div>
  )
}
