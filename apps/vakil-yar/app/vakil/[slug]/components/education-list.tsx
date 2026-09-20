import type { EducationItem } from './types'

interface EducationListProps {
  educations: EducationItem[]
  className?: string
  itemClassName?: string
}

export function EducationList({ educations, className, itemClassName }: EducationListProps) {
  return (
    <div className={className ?? 'space-y-2'}>
      {educations.map((e) => (
        <p key={e.id} className={itemClassName ?? 'text-sm text-muted-foreground'}>
          {e.degree}{e.fieldOfStudy ? ` — ${e.fieldOfStudy}` : ''} — {e.institution}{e.graduationYear ? ` (${e.graduationYear})` : ''}
        </p>
      ))}
    </div>
  )
}
