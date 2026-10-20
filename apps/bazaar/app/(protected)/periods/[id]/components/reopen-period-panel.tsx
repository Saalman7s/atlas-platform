// فاز ۱۷ گام ۵ — اقدام «بازگشایی دوره» روی دورهٔ CLOSED (کارت ۱۰؛ ق۱۴، ق۱۵).
//
// 🔴 دروازهٔ نمایش همین‌جا هم SUPER_ADMIN است — نه فقط «roles» در config/menu.ts
// (ق۱۳) و نه فقط دروازهٔ سروری کارت ۱۵ (`requireSuperAdmin`، بالاترین سطح، نه همان
// ADMIN معمولی بقیهٔ گام ۵). GET …/reopen خودش برای ADMIN معمولی ۴۰۳ می‌دهد، پس این
// بخش اصلاً fetch نمی‌کند مگر کاربر همین نقش را داشته باشد.
//
// ق۱۵: هشدارها رد نمی‌کنند — با یک تیک ترکیبی («خواندم و پذیرفتم») تاییدیه می‌خورند،
// نه چک‌باکس به‌ازای هر هشدار. روی ۴۰۹ با هشدارهای تازه، لیست و تیک هر دو بازنشانی
// می‌شوند (کارت ۱۰ — بند «باید»).
'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { toJalali, toJalaliDateTime } from '@atlas/persian-date'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  Checkbox,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  KeenIcon,
  Label,
  Skeleton,
  Textarea,
} from '@atlas/ui'
import type { ReopenFinding } from '@/lib/periods/reopen-preconditions'
import { ReopenApiError, reopenWarningKey, useReopenGate, useReopenPeriod } from '../hooks/use-period-detail'

export function ReopenPeriodPanel({
  id,
  depreciationApproval,
}: {
  id: string
  /** فاز ۲۱ کارت ۳۳ (ق۱۲ بند ۴/۴ب) — اگر دوره تأیید استهلاک داشته باشد، هشداری
   *  در دیالوگ نمایش می‌دهد که با بازگشایی تأیید پاک می‌شود. */
  depreciationApproval?: { approvedAt: string; approvedByName: string | null } | null
}) {
  const { data: session } = useSession()
  const isSuperAdmin = session?.user?.role === 'SUPER_ADMIN'

  const gate = useReopenGate(id, isSuperAdmin)
  const reopen = useReopenPeriod(id)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)
  const [blockers, setBlockers] = useState<ReopenFinding[]>([])
  const [warnings, setWarnings] = useState<ReopenFinding[]>([])

  // تازه‌ترین gate — چون کاربر می‌تواند دیالوگ را باز بگذارد و چیزی عوض شود (ق۱۵)
  useEffect(() => {
    if (gate.data) {
      setBlockers(gate.data.data.blockers)
      setWarnings(gate.data.data.warnings)
    }
  }, [gate.data])

  if (!isSuperAdmin) return null

  const history = gate.data?.data.history ?? []
  const canSubmit =
    reason.trim().length >= 10 && blockers.length === 0 && (warnings.length === 0 || acknowledged) && !reopen.isPending

  async function handleSubmit() {
    try {
      await reopen.mutateAsync({
        reason: reason.trim(),
        acknowledgedWarnings: warnings.map(reopenWarningKey),
      })
      setDialogOpen(false)
      setReason('')
      setAcknowledged(false)
    } catch (err) {
      if (err instanceof ReopenApiError) {
        if (err.blockers) setBlockers(err.blockers)
        if (err.warnings) {
          // ۴۰۹ با هشدار تازه — دوباره نشان بده و تیک قبلی را پاک کن (کارت ۱۰)
          setWarnings(err.warnings)
          setAcknowledged(false)
        }
      }
    }
  }

  return (
    <>
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (open) gate.refetch()
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>بازگشایی دورهٔ بسته</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-4">
            {/* فاز ۲۱ کارت ۳۳ (ق۱۲ بند ۴/۴ب) — هشدار پاک‌شدن تأیید استهلاک؛ فقط وقتی
                تأیید وجود دارد. ق۱۲: بازگشایی هر دو ستون را NULL می‌کند، پس تأیید پاک
                می‌شود و بستن دوباره باید دوباره تأیید کند. */}
            {depreciationApproval && (
              <Alert variant="warning" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="information-2" />
                </AlertIcon>
                <AlertDescription>
                  تأیید استهلاک این دوره (
                  {depreciationApproval.approvedByName ?? '—'}،{' '}
                  {toJalaliDateTime(depreciationApproval.approvedAt)}
                  ) پاک می‌شود و پس از بستن دوباره باید دوباره تأیید شود.
                </AlertDescription>
              </Alert>
            )}

            {/* ۰۴، شرط ۲: بکاپ الزامی قبل از هر تغییر — آرشیو قابل‌مرور، نه دکمهٔ بازگشت خودکار */}
            <Alert variant="info" appearance="light">
              <AlertIcon>
                <KeenIcon icon="information-2" />
              </AlertIcon>
              <AlertDescription>
                پیش از هر تغییری، یک پشتیبان کامل از همهٔ دوره‌های این سازمان خودکار
                گرفته می‌شود. این پشتیبان یک آرشیو قابل‌مرور است — دکمهٔ بازگشت خودکاری
                وجود ندارد.
              </AlertDescription>
            </Alert>

            {gate.isLoading && <Skeleton className="h-16 w-full rounded-md" />}

            {blockers.length > 0 && (
              <div className="space-y-1.5">
                <Badge variant="destructive" appearance="light" size="sm">
                  مسدود — {blockers.length.toLocaleString('fa-IR')} مورد
                </Badge>
                <ul className="space-y-1.5">
                  {blockers.map((b, idx) => (
                    <li
                      key={`${b.code}-${idx}`}
                      className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-2.5 text-sm"
                    >
                      <KeenIcon icon="information-2" className="size-4 mt-0.5 text-destructive shrink-0" />
                      <span>{b.message}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {warnings.length > 0 && (
              <div className="space-y-1.5">
                <Badge variant="warning" appearance="light" size="sm">
                  هشدار — {warnings.length.toLocaleString('fa-IR')} مورد
                </Badge>
                <ul className="space-y-1.5">
                  {warnings.map((w, idx) => (
                    <li
                      key={`${w.code}-${idx}`}
                      className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning/5 p-2.5 text-sm"
                    >
                      <KeenIcon icon="warning" className="size-4 mt-0.5 text-warning shrink-0" />
                      <span>{w.message}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex items-start gap-2 pt-1">
                  <Checkbox
                    id="reopen-ack"
                    checked={acknowledged}
                    onCheckedChange={(c) => setAcknowledged(c === true)}
                    className="mt-0.5"
                  />
                  <Label htmlFor="reopen-ack" className="cursor-pointer font-normal text-sm">
                    هشدارهای بالا را خواندم و پیامدهای آن را می‌پذیرم
                  </Label>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="reopen-reason" className="text-xs text-muted-foreground">
                دلیل بازگشایی (حداقل ۱۰ نویسه)
              </Label>
              <Textarea
                id="reopen-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
              />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={reopen.isPending}>
              انصراف
            </Button>
            <Button variant="destructive" onClick={handleSubmit} disabled={!canSubmit}>
              {reopen.isPending ? 'در حال بازگشایی...' : 'بازگشایی دوره'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader className="flex-wrap items-center justify-between gap-2.5">
          <CardHeading className="flex flex-col gap-1">
            <span>بازگشایی دوره</span>
            <span className="text-xs font-normal text-muted-foreground">
              فقط مدیر ارشد — با پشتیبان الزامی و تاییدیهٔ اخطارها
            </span>
          </CardHeading>
          <Button variant="outline" onClick={() => setDialogOpen(true)}>
            <KeenIcon icon="lock" className="size-4" />
            بازگشایی دوره
          </Button>
        </CardHeader>
        <CardContent className="space-y-2 pb-5">
          <span className="text-xs text-muted-foreground">تاریخچهٔ بازگشایی</span>
          {gate.isLoading ? (
            <Skeleton className="h-16 w-full rounded-md" />
          ) : history.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">این دوره تا کنون بازگشایی نشده.</p>
          ) : (
            <div className="space-y-2">
              {history.map((h) => (
                <div key={h.id} className="rounded-md border border-border p-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm">{h.createdByName}</span>
                    <span className="text-xs text-muted-foreground font-mono">{toJalali(h.createdAt)}</span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-6">{h.reason}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  )
}
