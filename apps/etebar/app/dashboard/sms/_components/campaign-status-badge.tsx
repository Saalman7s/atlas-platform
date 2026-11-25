// _components/campaign-status-badge.tsx — ETB-M28 کارت ۰۷
// کپی از apps/etebar/app/dashboard/promotions/_components/promotion-status-badge.tsx؛
// تفاوت: وضعیت‌های SmsCampaignStatus (DRAFT/RUNNING/PAUSED/DONE/CANCELLED)
import { Badge } from '@atlas/ui'
import type { BadgeProps } from '@atlas/ui'

export const campaignStatusLabels: Record<string, string> = {
  DRAFT: 'پیش‌نویس',
  RUNNING: 'در حال ارسال',
  PAUSED: 'متوقف',
  DONE: 'تکمیل‌شده',
  CANCELLED: 'لغوشده',
}

const campaignStatusVariants: Record<string, BadgeProps['variant']> = {
  DRAFT: 'secondary',
  RUNNING: 'warning',
  PAUSED: 'secondary',
  DONE: 'success',
  CANCELLED: 'destructive',
}

export function CampaignStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={campaignStatusVariants[status] ?? 'secondary'}>
      {campaignStatusLabels[status] ?? status}
    </Badge>
  )
}
