'use client'

import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { StatBox } from '@/components/common/stat-box'
import { useCampaignFunnel } from '@/hooks/use-sms-campaigns'

export function CampaignFunnel({ campaignId }: { campaignId: string | null }) {
  const { data, isLoading } = useCampaignFunnel(campaignId)
  if (!campaignId) return null
  if (isLoading) return <Skeleton className="h-40 w-full" />

  const funnel = data?.data
  if (!funnel) return null

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>قیف رهگیری کمپین</CardTitle>
        </CardHeading>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <StatBox label="ارسال‌شده" value={funnel.sent} />
          <StatBox label="خطا در ارسال" value={funnel.failed} />
          <StatBox label="کلیک" value={funnel.clicked} />
          <StatBox label="شروع" value={funnel.started} />
          <StatBox label="تکمیل" value={funnel.completed} />
          <StatBox label="خطا در فرم" value={funnel.error} />
          <StatBox label="رهاکرده" value={funnel.abandoned} />
        </div>
      </CardContent>
    </Card>
  )
}
