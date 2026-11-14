// Q3=ب: تأیید جابه‌جایی والد — نمایش تعداد زیرگروه‌ها/کالاهای متأثر.
// Q21=ب: وقتی والد جدید کالا دارد، اعلان «<والد> — عمومی» نمایش داده می‌شود.
// الگو: apps/bazaar/app/(protected)/inventory/discrepancies/components/period-choice-dialog.tsx
'use client'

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
} from '@atlas/ui'
import type { SubtreeCounts } from '../types'

export type MoveConfirmMode =
  /** صرفاً جابه‌جایی زیردرخت — والد جدید خالی است */
  | 'move-only'
  /** Q21=ب: والد جدید کالا دارد؛ زیرگروه «عمومی» خودکار ایجاد و کالاها منتقل می‌شوند */
  | 'move-with-q21'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** نام گروهی که جابه‌جا می‌شود */
  categoryName: string
  /** نام والد جدید (نمایشی) */
  newParentName: string | null
  /** شمارش زیردرخت گروه در حال جابه‌جا شدن */
  subtreeCounts: SubtreeCounts
  /** Q21=ب: تعداد کالاهایی که از والد جدید به «عمومی» منتقل می‌شوند */
  parentProductCount?: number
  mode: MoveConfirmMode
  isPending: boolean
  onConfirm: () => void
}

export function CategoryMoveConfirmDialog({
  open,
  onOpenChange,
  categoryName,
  newParentName,
  subtreeCounts,
  parentProductCount,
  mode,
  isPending,
  onConfirm,
}: Props) {
  const hasSubtree = subtreeCounts.categoryCount > 0 || subtreeCounts.productCount > 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تأیید جابه‌جایی گروه</DialogTitle>
          <DialogDescription>
            {newParentName
              ? `گروه «${categoryName}» به زیر «${newParentName}» منتقل می‌شود.`
              : `گروه «${categoryName}» به سطح اول درخت منتقل می‌شود.`}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          {/* Q3=ب: شمارش زیردرخت */}
          {hasSubtree && (
            <Alert variant="warning" appearance="light">
              <AlertIcon>
                <KeenIcon icon="warning" />
              </AlertIcon>
              <AlertDescription>
                این جابه‌جایی روی{' '}
                {subtreeCounts.categoryCount > 0 && (
                  <span className="font-medium">{subtreeCounts.categoryCount} زیرگروه</span>
                )}
                {subtreeCounts.categoryCount > 0 && subtreeCounts.productCount > 0 && ' و '}
                {subtreeCounts.productCount > 0 && (
                  <span className="font-medium">{subtreeCounts.productCount} کالا</span>
                )}{' '}
                هم اثر می‌گذارد — تنظیمات ارثی (تخفیف، مالیات، قیمت‌گذاری) از والد جدید
                به ارث می‌رسند.
              </AlertDescription>
            </Alert>
          )}

          {/* Q21=ب: اعلان ایجاد زیرگروه «عمومی» */}
          {mode === 'move-with-q21' && parentProductCount != null && parentProductCount > 0 && (
            <Alert variant="info" appearance="light">
              <AlertIcon>
                <KeenIcon icon="information-2" />
              </AlertIcon>
              <AlertDescription>
                گروه «{newParentName}» دارای{' '}
                <span className="font-medium">{parentProductCount} کالاست</span>. یک زیرگروه
                «{newParentName} — عمومی» ایجاد می‌شود و این{' '}
                <span className="font-medium">{parentProductCount} کالا</span> به آن منتقل
                می‌شوند. سپس گروه درخواستی زیر «{newParentName}» ساخته می‌شود.
              </AlertDescription>
            </Alert>
          )}

          <ul className="text-xs text-muted-foreground space-y-2 list-disc ps-5">
            <li>جابه‌جایی روی گزارش‌های گذشته («فروش به تفکیک گروه») اثری ندارد.</li>
            <li>این عملیات قابل بازگشت است — والد را دوباره می‌توان تغییر داد.</li>
          </ul>
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            انصراف
          </Button>
          <Button variant="primary" disabled={isPending} onClick={onConfirm}>
            {isPending ? 'در حال جابه‌جایی...' : 'تأیید جابه‌جایی'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
