/* eslint-disable @next/next/no-img-element */
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/
// (detail-tab Card) + apps/etebar/app/dashboard/logs/page.tsx (the read-only timeline-style list)
//
// Read-only: reporting a shortage or a loss is the destination agent's surface (card ۹), and this
// page carries no write control for any role (پیوست۱ بند۲).
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState } from '@atlas/ui'
import type { DiscrepancyKind } from '@prisma/barname-client'
import { discrepancyKindLabels, discrepancyKindVariants } from '../../_lib/waybill-labels'

export interface DiscrepancyView {
  id: string
  kind: DiscrepancyKind
  description: string | null
  count: number
  photoCount: number
  /** Already Jalali (`toJalaliDateTime`) */
  createdAt: string
  reportedByName: string
}

interface DiscrepanciesPanelProps {
  waybillId: string
  items: DiscrepancyView[]
}

export function DiscrepanciesPanel({ waybillId, items }: DiscrepanciesPanelProps) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-10">
          <EmptyState
            title="کسری یا مفقودی ثبت نشده است"
            description="برای این بارنامه هیچ گزارش کسری یا مفقودی از طرف نماینده‌ی مقصد ثبت نشده است."
            illustration="2"
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-5">
      {items.map((item) => (
        <Card key={item.id}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5">
              <Badge variant={discrepancyKindVariants[item.kind]}>
                {discrepancyKindLabels[item.kind]}
              </Badge>
              <span className="text-sm font-normal text-muted-foreground">
                {item.count.toLocaleString('fa-IR')} بسته · {item.createdAt} · گزارش‌دهنده:{' '}
                {item.reportedByName}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm">
              {item.description ?? <span className="text-muted-foreground">بدون توضیح</span>}
            </p>
            {item.photoCount > 0 && (
              <div className="flex flex-wrap gap-3">
                {Array.from({ length: item.photoCount }).map((_, photoIndex) => (
                  <img
                    key={photoIndex}
                    // `Discrepancy.photoKeys[]` هم object key است؛ مسیر زیر با شناسه‌ی خودِ
                    // رکورد (نه اندیس فهرست، که با ترتیب کوئری عوض می‌شود) و پس از سنجش
                    // تعلقش به همین بارنامه، به presigned URL ریدایرکت می‌کند.
                    src={`/dashboard/waybills/${waybillId}/photo?kind=discrepancy&discrepancyId=${item.id}&index=${photoIndex}`}
                    alt={`عکس ${discrepancyKindLabels[item.kind]} — ${photoIndex + 1}`}
                    className="h-40 w-40 object-cover rounded-xl border border-border bg-background"
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
