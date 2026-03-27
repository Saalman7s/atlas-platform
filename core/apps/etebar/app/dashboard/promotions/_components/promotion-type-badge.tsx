import { Badge } from '@/components/ui/badge'
import { promotionTypeLabels, promotionTypeVariants } from '@/lib/constants/promotion'

export function PromotionTypeBadge({ type }: { type: string }) {
  return (
    <Badge variant={promotionTypeVariants[type] ?? 'secondary'}>
      {promotionTypeLabels[type] ?? type}
    </Badge>
  )
}
