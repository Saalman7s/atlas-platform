import { Badge } from '@/components/ui/badge'
import { promotionStatusLabels, promotionStatusVariants } from '@/lib/constants/promotion'
import { promotionTypeLabels, promotionTypeVariants } from '@/lib/constants/promotion'
import { promotionChannelLabels, promotionChannelVariants } from '@/lib/constants/promotion'

export function PromotionStatusBadge({ status }: { status: string }) {
  return <Badge variant={promotionStatusVariants[status] ?? 'secondary'}>{promotionStatusLabels[status] ?? status}</Badge>
}

export function PromotionTypeBadge({ type }: { type: string }) {
  return <Badge variant={promotionTypeVariants[type] ?? 'secondary'}>{promotionTypeLabels[type] ?? type}</Badge>
}

export function PromotionChannelBadge({ channel }: { channel: string }) {
  return <Badge variant={promotionChannelVariants[channel] ?? 'secondary'}>{promotionChannelLabels[channel] ?? channel}</Badge>
}
