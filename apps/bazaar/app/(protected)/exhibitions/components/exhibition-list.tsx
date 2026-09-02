// Source: apps/bazaar/app/(protected)/sponsors/components/sponsor-list.tsx (همان الگوی کارت + Switch)
'use client'

import { useState } from 'react'
import { toJalali } from '@atlas/persian-date'
import { Badge, Button, Card, EmptyState, KeenIcon, Skeleton, Switch } from '@atlas/ui'
import { useStoreSettings } from '@/providers/store-settings-provider'
import { useExhibitionsAll, useUpdateExhibition } from '../hooks/use-exhibitions'
import { ExhibitionFormSheet } from './exhibition-form-sheet'
import type { ExhibitionRow } from '../types'

export function ExhibitionList() {
  const { data, isLoading } = useExhibitionsAll()
  const items = data?.data.items ?? []
  const updateExhibition = useUpdateExhibition()
  const { settings } = useStoreSettings()
  const [editTarget, setEditTarget] = useState<ExhibitionRow | null>(null)

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-md" />
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="هیچ نمایشگاهی ثبت نشده"
        description="اولین نمایشگاه را ثبت کنید تا بتوانید در تنظیمات فروشگاه دورهٔ جاری را روی آن بگذارید"
        illustration="1"
      />
    )
  }

  return (
    <>
      <ExhibitionFormSheet
        open={Boolean(editTarget)}
        onOpenChange={(o) => !o && setEditTarget(null)}
        exhibition={editTarget}
      />

      <div className="space-y-3">
        {items.map((exhibition) => (
          <Card key={exhibition.id} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col gap-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-foreground">{exhibition.title}</span>
                  {/* دورهٔ جاری از تنظیمات فروشگاه می‌آید — این‌جا فقط نشان داده می‌شود،
                      تا معلوم باشد فروشِ امروز به کدام نمایشگاه ثبت می‌شود */}
                  {settings.activeExhibitionId === exhibition.id && (
                    <Badge variant="success" appearance="light" size="sm">
                      دورهٔ جاری
                    </Badge>
                  )}
                  {!exhibition.isActive && (
                    <Badge variant="destructive" appearance="light" size="sm">
                      غیرفعال
                    </Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary-foreground">
                  <span>
                    {toJalali(exhibition.startDate)} تا {toJalali(exhibition.endDate)}
                  </span>
                  {exhibition.location && (
                    <span className="flex items-center gap-1">
                      <KeenIcon icon="geolocation" className="size-3.5" />
                      {exhibition.location}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button variant="outline" size="sm" onClick={() => setEditTarget(exhibition)}>
                  <KeenIcon icon="pencil" className="me-1.5 size-3.5" />
                  ویرایش
                </Button>
                <Switch
                  checked={exhibition.isActive}
                  aria-label={`فعال بودن ${exhibition.title}`}
                  onCheckedChange={(checked) =>
                    updateExhibition.mutate({ id: exhibition.id, isActive: checked })
                  }
                />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}
