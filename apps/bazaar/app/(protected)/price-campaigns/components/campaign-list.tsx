// Source: apps/bazaar/app/(protected)/exhibitions/components/exhibition-list.tsx (همان الگوی کارت)
'use client'

import { useState } from 'react'
import { toJalali } from '@atlas/persian-date'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Card,
  EmptyState,
  KeenIcon,
  Skeleton,
} from '@atlas/ui'
import { useCategoryList } from '../../categories/hooks/use-categories'
import { useDeletePriceCampaign, usePriceCampaignList } from '../hooks/use-price-campaigns'
import { CampaignFormSheet } from './campaign-form-sheet'
import type { PriceCampaignRow } from '../types'

type CampaignStatus = 'active' | 'scheduled' | 'expired' | 'inactive'

function statusOf(c: PriceCampaignRow, now = new Date()): CampaignStatus {
  if (!c.isActive) return 'inactive'
  if (new Date(c.startsAt) > now) return 'scheduled'
  if (c.endsAt && new Date(c.endsAt) < now) return 'expired'
  return 'active'
}

const STATUS_LABEL: Record<CampaignStatus, { label: string; variant: 'success' | 'warning' | 'secondary' | 'destructive' }> = {
  active: { label: 'فعال', variant: 'success' },
  scheduled: { label: 'زمان‌بندی‌شده', variant: 'warning' },
  expired: { label: 'منقضی', variant: 'secondary' },
  inactive: { label: 'خاموش', variant: 'destructive' },
}

export function CampaignList() {
  const { data, isLoading } = usePriceCampaignList()
  const items = data?.data.items ?? []
  const { data: categoryData } = useCategoryList()
  const categories = categoryData?.data?.items ?? []
  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? id

  const deleteCampaign = useDeletePriceCampaign()
  const [editTarget, setEditTarget] = useState<PriceCampaignRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<PriceCampaignRow | null>(null)

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-md" />
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="هیچ کمپینی ثبت نشده"
        description="کمپین قیمت جشنواره بسازید تا قیمت رُند و جذاب خودکار روی محصولات اعمال شود"
        illustration="1"
      />
    )
  }

  return (
    <>
      <CampaignFormSheet
        open={Boolean(editTarget)}
        onOpenChange={(o) => !o && setEditTarget(null)}
        campaign={editTarget}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف کمپین</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف «{deleteTarget?.title}» مطمئن هستید؟ فاکتورهای ثبت‌شدهٔ گذشته تحت تأثیر قرار
              نمی‌گیرند (تخفیف روی آن‌ها اسنپ‌شات است).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) {
                  await deleteCampaign.mutateAsync(deleteTarget.id)
                  setDeleteTarget(null)
                }
              }}
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="space-y-3">
        {items.map((campaign) => {
          const status = STATUS_LABEL[statusOf(campaign)]
          return (
            <Card key={campaign.id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">{campaign.title}</span>
                    <Badge variant={status.variant} appearance="light" size="sm">
                      {status.label}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary-foreground">
                    <span dir="ltr" className="font-mono">
                      {campaign.percent}٪ — گرد به {campaign.roundStep.toLocaleString('fa-IR')} − {campaign.charmDelta.toLocaleString('fa-IR')}
                    </span>
                    <span>
                      {toJalali(campaign.startsAt)} تا {campaign.endsAt ? toJalali(campaign.endsAt) : 'بی‌پایان'}
                    </span>
                    <span>
                      {campaign.categoryIds.length === 0
                        ? 'همهٔ کالاها'
                        : campaign.categoryIds.map(categoryName).join('، ')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => setEditTarget(campaign)}>
                    <KeenIcon icon="pencil" className="me-1.5 size-3.5" />
                    ویرایش
                  </Button>
                  <Button
                    variant="outline"
                    mode="icon"
                    size="sm"
                    aria-label="حذف"
                    onClick={() => setDeleteTarget(campaign)}
                  >
                    <KeenIcon icon="trash" className="size-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </>
  )
}
