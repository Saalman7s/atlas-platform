import { Badge } from '@atlas/ui'
import { promotionTypeLabels, promotionTypeVariants } from '@/lib/constants/promotion'

export function PromotionTypeBadge({ type }: { type: string }) {
  return (
    <Badge variant={promotionTypeVariants[type] ?? 'secondary'}>
      {promotionTypeLabels[type] ?? type}
    </Badge>
  )
}
