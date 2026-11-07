// Source: vendor/metronic/metronic-tailwind-react-concepts (الگوی هدر container-fluid)
'use client'

import { useEffect, useRef, useState } from 'react'
import { Button, Card, Container, KeenIcon } from '@atlas/ui'
import { useActiveShift } from './hooks/use-shifts'
import { OpenShiftDialog } from './components/open-shift-dialog'
import { CloseShiftDialog } from './components/close-shift-dialog'
import { ShiftList } from './components/shift-list'
import { ShiftReport } from './components/shift-report'
import { StaleShiftNotice } from './components/stale-shift-notice'
import { isStaleShift } from '@/lib/shift/is-stale-shift'
import { useMoney } from '@/hooks/use-money'

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('fa-IR', { dateStyle: 'short', timeStyle: 'short' })
}

export default function ShiftsPage() {
  const { formatMoney: fmt } = useMoney()
  const [openDialog, setOpenDialog]   = useState(false)
  const [closeDialog, setCloseDialog] = useState(false)
  const { data: activeData, isLoading } = useActiveShift()
  const activeShift = activeData?.data ?? null

  // شیفتی که از روز قبل باز مانده. تا بسته نشود فروش امروز به آن می‌چسبد.
  const stale = activeShift ? isStaleShift(activeShift.openedAt) : false

  // دیالوگ بستن یک بار خودکار باز می‌شود — همان کاری که اپراتور باید بکند. اگر
  // ببندد و صرف‌نظر کند دوباره باز نمی‌شود (هشدار روی صفحه می‌ماند)، وگرنه صفحه
  // عملاً قفل می‌شد.
  const autoPrompted = useRef(false)
  useEffect(() => {
    if (stale && !autoPrompted.current) {
      autoPrompted.current = true
      setCloseDialog(true)
    }
  }, [stale])

  return (
    <>
      <Container width="fluid" className="space-y-5 lg:space-y-9">
        <div className="flex items-center flex-wrap gap-2.5 justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-bold text-foreground">شیفت‌ها</h1>
            <span className="text-sm text-muted-foreground">مدیریت شیفت کاری و بستن صندوق</span>
          </div>
          {activeShift ? (
            <Button variant="destructive" onClick={() => setCloseDialog(true)}>
              <KeenIcon icon="lock" className="size-4" />
              بستن شیفت
            </Button>
          ) : (
            <Button variant="mono" onClick={() => setOpenDialog(true)}>
              <KeenIcon icon="exit-right-corner" className="size-4" />
              باز کردن شیفت
            </Button>
          )}
        </div>

        <div className="space-y-6">
          {activeShift && stale && (
            <StaleShiftNotice openedAt={activeShift.openedAt} onClose={() => setCloseDialog(true)} />
          )}

          {/* وضعیت شیفت جاری */}
          {isLoading ? (
            <p className="text-sm text-muted-foreground">در حال بارگذاری...</p>
          ) : activeShift ? (
            <Card className="p-4 border-success/30 bg-success/5">
              <div className="flex items-center gap-2 text-success font-semibold mb-2">
                <KeenIcon icon="check-circle" className="size-4" />
                شیفت باز است
              </div>
              <div className="text-sm text-muted-foreground space-y-1">
                <p>باز شده: <span className="text-foreground font-mono">{formatDateTime(activeShift.openedAt)}</span></p>
                <p>موجودی ابتدایی: <span className="text-foreground font-mono">{fmt(activeShift.openingCash)}</span></p>
              </div>
              <div className="mt-3">
                <ShiftReport shiftId={activeShift.id} />
              </div>
            </Card>
          ) : (
            <Card className="p-4 border-warning/30 bg-warning/5">
              <div className="flex items-center gap-2 text-warning font-semibold mb-1">
                <KeenIcon icon="information" className="size-4" />
                شیفتی باز نیست
              </div>
              <p className="text-sm text-muted-foreground">
                برای ثبت فاکتور ابتدا یک شیفت باز کنید.
              </p>
            </Card>
          )}

          {/* تاریخچه */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground mb-3">تاریخچهٔ شیفت‌ها</h2>
            <ShiftList />
          </div>
        </div>
      </Container>

      <OpenShiftDialog open={openDialog} onOpenChange={setOpenDialog} />
      {activeShift && (
        <CloseShiftDialog shift={activeShift} open={closeDialog} onOpenChange={setCloseDialog} />
      )}
    </>
  )
}
