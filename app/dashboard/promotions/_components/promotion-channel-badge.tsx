import { Badge } from '@/components/ui/badge'
import { promotionChannelLabels, promotionChannelVariants } from '@/lib/constants/promotion'

export function PromotionChannelBadge({ channel }: { channel: string }) {
  return (
    <Badge variant={promotionChannelVariants[channel] ?? 'secondary'}>
      {promotionChannelLabels[channel] ?? channel}
    </Badge>
  )
}
