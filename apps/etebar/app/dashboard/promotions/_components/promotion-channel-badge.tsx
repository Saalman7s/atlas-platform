import { Badge } from '@atlas/ui'
import { promotionChannelLabels, promotionChannelVariants } from '@/lib/constants/promotion'

export function PromotionChannelBadge({ channel }: { channel: string }) {
  return (
    <Badge variant={promotionChannelVariants[channel] ?? 'secondary'}>
      {promotionChannelLabels[channel] ?? channel}
    </Badge>
  )
}
