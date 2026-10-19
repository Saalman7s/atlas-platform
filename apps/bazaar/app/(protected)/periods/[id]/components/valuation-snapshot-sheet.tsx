// فاز ۱۷ گام ۵ — سیشیت «محاسبهٔ ارزش موجودی» از روی یک یافتهٔ پیش‌بررسی بستن دوره
// (کارت ۱۷؛ شکاف اندازه‌گیری‌شده توسط کارت ۱۳ اجرای A: کارت ۰۵ فقط API ساخته بود،
// هیچ صفحه‌ای آن را صدا نمی‌زد).
//
// 🔴 تاریخ و basis را خودِ یافته تعیین می‌کند (PERIOD_END_SNAPSHOT_MISSING ⟹ endDate
// دوره با basis=PERIOD_END، OPENING_SEED_MISSING ⟹ startDate با basis=OPENING_SEED)
// — این Sheet هیچ ورودی تاریخ/basis از کاربر نمی‌گیرد؛ close-period-panel.tsx این دو
// مقدار را از period.startDate/endDate می‌سازد و این‌جا فقط نمایش می‌دهد.
//
// شکل Sheet: period-form-sheet.tsx (کارت ۰۹). جدول: الگوی @atlas/ui Table همین پوشه
// (profit-distribution-table.tsx) — دقیق‌تر از capital-ledger-sheet.tsx که کارت نام
// برده، چون آن فایل اصلاً Table نمی‌سازد (لیست div است)؛ همین پوشه الگوی Table واقعی
// دارد و با formatToman/ScrollArea‌اش هم‌خوان‌تر است (بهبود کارت).
'use client'

import { toJalali } from '@atlas/persian-date'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Button,
  KeenIcon,
  ScrollArea,
  ScrollBar,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { formatToman } from '@/app/(protected)/products/lib/format'
import type { ValuationBasis } from '@/lib/inventory/valuation-as-of'
import { useCreateValuationSnapshot, useValuationPreview } from '../hooks/use-period-detail'

const BASIS_LABEL: Record<ValuationBasis, string> = {
  OPENING_SEED: 'موجودی ابتدای دوره (OPENING_SEED)',
  MONTH_END: 'پایان ماه (MONTH_END)',
  PERIOD_END: 'موجودی پایان دوره (PERIOD_END)',
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  periodId: string
  basis: ValuationBasis
  dateOnly: string
}

export function ValuationSnapshotSheet({ open, onOpenChange, periodId, basis, dateOnly }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>محاسبهٔ ارزش موجودی</SheetTitle>
        </SheetHeader>
        {open && (
          <ValuationSheetBody
            periodId={periodId}
            basis={basis}
            dateOnly={dateOnly}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

function ValuationSheetBody({
  periodId,
  basis,
  dateOnly,
  onDone,
}: {
  periodId: string
  basis: ValuationBasis
  dateOnly: string
  onDone: () => void
}) {
  const preview = useValuationPreview(dateOnly, basis, true)
  const commit = useCreateValuationSnapshot(periodId)

  const data = preview.data?.data

  async function handleCommit() {
    await commit.mutateAsync({ asOf: dateOnly, basis })
    onDone()
  }

  return (
    <>
      <SheetBody className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">{BASIS_LABEL[basis]}</span>
            {/* تاریخ از یافته می‌آید، نه از کاربر — toJalali روی رشتهٔ YYYY-MM-DD امن است
                (new Date('YYYY-MM-DD') نیمه‌شب UTC می‌شود؛ تهران +۳:۳۰ هرگز به روز قبل
                نمی‌رود، فقط جهت toISOString خطرناک است، نه این جهت). */}
            <span className="text-sm font-medium text-foreground">{toJalali(dateOnly)}</span>
          </div>
          {data && <span className="text-sm font-semibold font-mono">{formatToman(data.totalValue)}</span>}
        </div>

        {preview.isLoading ? (
          <Skeleton className="h-40 w-full rounded-md" />
        ) : preview.isError ? (
          <Alert variant="destructive" appearance="light">
            <AlertIcon>
              <KeenIcon icon="information-2" />
            </AlertIcon>
            <AlertTitle>خطا در محاسبهٔ پیش‌نمایش</AlertTitle>
            <AlertDescription>{(preview.error as Error)?.message ?? 'خطای نامشخص'}</AlertDescription>
          </Alert>
        ) : data ? (
          <>
            {/* ق۲ بند ۳ — موجودی بدون بهای شناخته‌شده صفر می‌شود و شمرده می‌شود، حدس
                زده نمی‌شود؛ این‌جا همان شمارش به کاربر گفته می‌شود، نه پنهان. */}
            {data.uncostedProductCount > 0 && (
              <Alert variant="warning" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="information-2" />
                </AlertIcon>
                <AlertDescription>
                  موجودی بدون بهای شناخته‌شده: {data.uncostedProductCount.toLocaleString('fa-IR')} کالا
                </AlertDescription>
              </Alert>
            )}

            {data.negativeQtyProductCount > 0 && (
              <Alert variant="warning" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="information-2" />
                </AlertIcon>
                <AlertDescription>
                  موجودی منفی: {data.negativeQtyProductCount.toLocaleString('fa-IR')} کالا — ارزش این کالاها صفر
                  شمرده شده است
                </AlertDescription>
              </Alert>
            )}

            {data.lines.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                هیچ کالایی با موجودی غیرصفر در این تاریخ یافت نشد.
              </p>
            ) : (
              <ScrollArea className="max-h-80">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {/* شناسهٔ کالا، نه نام: این مسیر (کارت ۰۵) نام محصول را برنمی‌گرداند
                          و هیچ API دسته‌ایِ شناسه←نامی بیرون از مالکیت این کارت نیست که
                          بدون ویرایش یک مسیر دیگر صدا زده شود — در گزارش یادآوری شده. */}
                      <TableHead>شناسهٔ کالا</TableHead>
                      <TableHead>تعداد</TableHead>
                      <TableHead>بهای واحد</TableHead>
                      <TableHead>ارزش</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.lines.map((line) => (
                      <TableRow key={line.productId}>
                        <TableCell className="font-mono text-xs text-muted-foreground">{line.productId}</TableCell>
                        <TableCell className="font-mono text-sm">{line.qty.toLocaleString('fa-IR')}</TableCell>
                        <TableCell className="font-mono text-sm">
                          {line.unitCost === null ? '—' : formatToman(line.unitCost)}
                        </TableCell>
                        <TableCell className="font-mono text-sm font-semibold">{formatToman(line.value)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            )}
          </>
        ) : null}
      </SheetBody>

      <SheetFooter>
        <Button variant="outline" onClick={onDone} disabled={commit.isPending}>
          انصراف
        </Button>
        <Button
          variant="primary"
          disabled={!data || preview.isLoading || commit.isPending}
          onClick={handleCommit}
        >
          {commit.isPending ? 'در حال ثبت...' : 'ثبت اسنپ‌شات'}
        </Button>
      </SheetFooter>
    </>
  )
}
