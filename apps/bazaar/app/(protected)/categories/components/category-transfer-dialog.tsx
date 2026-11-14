// Q40=ج: دیالوگ «انتقال کالاها و غیرفعال‌سازی» — نه «انتقال و حذف».
// گروه منبع فقط غیرفعال می‌شود (isActive=false)؛ حذف نمی‌شود.
// گزارش‌های گذشته («فروش به تفکیک گروه») جابه‌جا نمی‌شوند — هر ردیف
// فروش گروه لحظهٔ ثبت را نگه می‌دارد (کارت ۲۸).
// الگو: apps/bazaar/app/(protected)/inventory/discrepancies/components/period-choice-dialog.tsx
'use client'

import { useMemo, useState } from 'react'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  KeenIcon,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { getDescendantIds } from '../lib/tree'
import type { CategoryRow, SubtreeCounts } from '../types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** گروهی که کالاهایش منتقل و غیرفعال می‌شود */
  source: CategoryRow
  /** شمارش واقعی از GET /api/categories/[id]/subtree — null یعنی هنوز بارگذاری نشده */
  counts: SubtreeCounts | null
  /** آیا fetch شمارش در جریان است؟ */
  isLoadingCounts?: boolean
  /** همهٔ گروه‌های سازمان — برای picker مقصد */
  allCategories: CategoryRow[]
  isPending: boolean
  onConfirm: (targetCategoryId: string) => void
}

export function CategoryTransferDialog({
  open,
  onOpenChange,
  source,
  counts,
  isLoadingCounts = false,
  allCategories,
  isPending,
  onConfirm,
}: Props) {
  const [targetId, setTargetId] = useState<string>('')
  const productCount = counts?.productCount ?? 0
  const categoryCount = counts?.categoryCount ?? 0

  // Q40=ج: مقصد باید برگ فعال باشد و زیردرخت منبع نباشد
  const leafActiveTargets = useMemo(() => {
    const childIds = new Set(allCategories.map((c) => c.parentId).filter(Boolean) as string[])
    const descendantIds = getDescendantIds(allCategories, source.id)
    return allCategories.filter(
      (c) =>
        c.id !== source.id &&
        !descendantIds.has(c.id) &&
        c.isActive &&
        !childIds.has(c.id), // برگ = کسی پدر آن نیست
    )
  }, [allCategories, source.id])

  function handleConfirm() {
    if (!targetId) return
    onConfirm(targetId)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) setTargetId('')
        onOpenChange(v)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>انتقال کالاها و غیرفعال‌سازی</DialogTitle>
          <DialogDescription>
            {isLoadingCounts || counts === null ? (
              <>در حال بارگذاری اطلاعات گروه «{source.name}»...</>
            ) : productCount > 0 || categoryCount > 0 ? (
              <>
                {productCount > 0 && categoryCount > 0 ? (
                  <>
                    <span className="font-medium">{productCount} کالا</span> و{' '}
                    <span className="font-medium">{categoryCount} زیرگروه</span> از گروه «
                    {source.name}» تحت‌تأثیر قرار می‌گیرند.
                  </>
                ) : productCount > 0 ? (
                  <>
                    <span className="font-medium">{productCount} کالا</span> از گروه «{source.name}»
                    به گروه مقصد منتقل می‌شوند.
                  </>
                ) : (
                  <>
                    گروه «{source.name}» دارای{' '}
                    <span className="font-medium">{categoryCount} زیرگروه</span> است.
                  </>
                )}
              </>
            ) : (
              <>گروه «{source.name}» بدون کالا و زیرگروه غیرفعال می‌شود.</>
            )}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <Alert variant="warning" appearance="light">
            <AlertIcon>
              <KeenIcon icon="warning" />
            </AlertIcon>
            <AlertDescription>
              گروه «{source.name}» پس از این عملیات <span className="font-medium">غیرفعال</span>{' '}
              می‌شود، نه حذف. گزارش‌های گذشتهٔ «فروش به تفکیک گروه» جابه‌جا نمی‌شوند —
              هر ردیف فروش، گروه لحظهٔ ثبت خودش را برای همیشه نگه می‌دارد.
            </AlertDescription>
          </Alert>

          {productCount > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="transfer-target">گروه مقصد (برگ فعال)</Label>
              <Select value={targetId} onValueChange={setTargetId}>
                <SelectTrigger id="transfer-target">
                  <SelectValue placeholder="انتخاب گروه مقصد..." />
                </SelectTrigger>
                <SelectContent>
                  {leafActiveTargets.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      هیچ گروه برگ فعال دیگری وجود ندارد
                    </div>
                  ) : (
                    leafActiveTargets.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                فقط گروه‌های برگ (بدون زیرگروه) و فعال در این فهرست نمایش داده می‌شوند
                (Q1=الف، Q40=ج)
              </p>
            </div>
          )}

          <ul className="text-xs text-muted-foreground space-y-2 list-disc ps-5">
            <li>
              گروه «{source.name}» <span className="font-medium">غیرفعال و نگه داشته</span>{' '}
              می‌شود، نه حذف — سوابق فروش و خرید دست‌نخورده می‌مانند.
            </li>
            <li>این عملیات قابل بازگشت نیست بدون دخالت دستی.</li>
          </ul>
        </DialogBody>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              setTargetId('')
              onOpenChange(false)
            }}
            disabled={isPending}
          >
            انصراف
          </Button>
          <Button
            variant="destructive"
            disabled={isPending || isLoadingCounts || counts === null || (productCount > 0 && !targetId)}
            onClick={handleConfirm}
          >
            {isPending ? 'در حال انتقال...' : 'تأیید انتقال و غیرفعال‌سازی'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
