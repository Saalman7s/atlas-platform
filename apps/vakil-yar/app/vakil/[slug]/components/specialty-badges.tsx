import { Badge } from '@atlas/ui'
import type { SpecialtyItem } from './types'

interface SpecialtyBadgesProps {
  specialties: SpecialtyItem[]
  justify?: 'center' | 'start'
}

export function SpecialtyBadges({ specialties, justify = 'center' }: SpecialtyBadgesProps) {
  if (specialties.length === 0) return null
  return (
    <div className={`flex flex-wrap gap-1.5 ${justify === 'center' ? 'justify-center' : 'justify-start'}`}>
      {specialties.map((s) => (
        <Badge key={s.id} variant="secondary">{s.label}</Badge>
      ))}
    </div>
  )
}
