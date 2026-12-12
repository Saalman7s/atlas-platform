'use client'

import { Link2, Send, MousePointerClick, PlayCircle, CheckCircle2, XCircle, LogOut } from 'lucide-react'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { StatBox, statColorClasses } from '@/bonyad/components/common/stat-box'
import { useCampaignFunnel } from '@/bonyad/hooks/use-sms-campaigns'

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
          <div className="flex items-center gap-2.5">
            <div className={`flex items-center justify-center size-8 rounded-lg shrink-0 ${statColorClasses.info}`}>
              <Link2 className="size-4" />
            </div>
            <CardTitle>قیف رهگیری کمپین</CardTitle>
          </div>
        </CardHeading>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <StatBox label="ارسال‌شده" value={funnel.sent} icon={Send} color="primary" />
          <StatBox label="خطا در ارسال" value={funnel.failed} icon={XCircle} color="destructive" />
          <StatBox label="کلیک" value={funnel.clicked} icon={MousePointerClick} color="info" />
          <StatBox label="شروع" value={funnel.started} icon={PlayCircle} color="warning" />
          <StatBox label="تکمیل" value={funnel.completed} icon={CheckCircle2} color="success" />
          <StatBox label="خطا در فرم" value={funnel.error} icon={XCircle} color="destructive" />
          <StatBox label="رهاکرده" value={funnel.abandoned} icon={LogOut} color="secondary" />
        </div>
      </CardContent>
    </Card>
  )
}
