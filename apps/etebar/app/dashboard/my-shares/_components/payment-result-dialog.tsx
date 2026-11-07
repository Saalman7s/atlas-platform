'use client'

import { useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ImageDown, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useTenantName } from '@/hooks/use-tenant-name'
import { getZibalStatusMessage } from '@/lib/zibal-status'
import { Button, Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, KeenIcon } from '@atlas/ui'

/**
 * نتیجهٔ بازگشت از درگاه زیبال (SHAREHOLDER_REGISTER.md §۴): `payment-callback` کاربر را با
 * `?payment=success` یا `?payment=failed` به این صفحه برمی‌گرداند. قبلاً هیچ پیامی نشان داده
 * نمی‌شد و کاربر فقط در فهرست تراکنش‌ها «ناموفق» را می‌دید.
 *
 * وضعیت دقیق خرید (پرداخت‌شده / در انتظار تأیید شرکت تعاونی) از خود کارت سهام خوانده می‌شود؛
 * این دیالوگ فقط موفق/ناموفق بودنِ پرداخت را اعلام می‌کند و بعد از بستن، پارامتر را از آدرس
 * پاک می‌کند تا رفرش صفحه دوباره همین پیام را نشان ندهد.
 */
interface PaymentResultDialogProps {
  awaitingApproval?: boolean
  /** شناسهٔ آخرین خرید واجد شرایط برای دانلود فیش — از purchases گرفته می‌شود چون latestOpenPurchase فاقد id است */
  receiptPurchaseId?: string
}

export function PaymentResultDialog({ awaitingApproval = false, receiptPurchaseId }: PaymentResultDialogProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const org = useTenantName()
  const payment = searchParams.get('payment')
  // کد عددی زیبال (`status` callback) — route.ts با `&code=<number>` ارسال می‌کند (نه متن آزاد).
  // کد ناشناس یا غایب ⇒ `undefined` ⇒ پیام عمومی پایین‌تر نشان داده می‌شود.
  const rawCode = searchParams.get('code')
  const reason = rawCode != null && Number.isInteger(Number(rawCode))
    ? getZibalStatusMessage(Number(rawCode))
    : undefined
  const [dismissed, setDismissed] = useState(false)
  const [downloading, setDownloading] = useState(false)

  if (payment !== 'success' && payment !== 'failed') return null

  const succeeded = payment === 'success'
  const open = !dismissed

  function close() {
    setDismissed(true)
    router.replace(pathname)
  }

  async function downloadReceipt() {
    if (!receiptPurchaseId || downloading) return
    setDownloading(true)
    try {
      const res = await fetch(`/api/shares/purchases/${receiptPurchaseId}/receipt`)
      if (!res.ok) {
        toast.error('فیش این تراکنش در دسترس نیست')
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `فیش-پرداختی-${receiptPurchaseId}.png`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('فیش این تراکنش در دسترس نیست')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) close() }}>
      <DialogContent className="max-w-md" data-testid="payment-result-dialog" data-result={payment}>
        <DialogHeader>
          <DialogTitle>{succeeded ? 'پرداخت موفق' : 'پرداخت ناموفق'}</DialogTitle>
          <DialogDescription className="sr-only">نتیجهٔ پرداخت خرید سهم</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="flex items-start gap-3">
            <div
              className={`flex items-center justify-center size-10 shrink-0 rounded-full ${
                succeeded ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
              }`}
            >
              <KeenIcon icon={succeeded ? 'check-circle' : 'information-2'} className="text-lg" />
            </div>
            <p className="text-sm text-secondary-foreground">
              {succeeded
                ? awaitingApproval
                  ? `پرداخت شما با موفقیت انجام شد. درخواست عضویت شما برای تأیید به ${org} ارسال شد؛ پس از تأیید، شما سهامدار تعاونی خواهید شد.`
                  : 'پرداخت شما با موفقیت انجام شد و سهام خریداری‌شده به موجودی شما اضافه شد.'
                : reason
                  ? `${reason}. اگر مبلغی کسر شده باشد، طی ۷۲ ساعت به‌صورت خودکار بازمی‌گردد. می‌توانید دوباره تلاش کنید.`
                  : 'پرداخت انجام نشد و مبلغی از حساب شما کسر نشده است. اگر مبلغ کسر شده باشد، طی ۷۲ ساعت به‌صورت خودکار بازمی‌گردد. می‌توانید دوباره تلاش کنید.'}
            </p>
          </div>
        </DialogBody>
        <DialogFooter>
          {succeeded && receiptPurchaseId && (
            <Button
              variant="outline"
              onClick={downloadReceipt}
              disabled={downloading}
              data-testid="payment-result-download"
            >
              {downloading
                ? <Loader2 className="size-4 animate-spin me-1.5" />
                : <ImageDown className="size-4 me-1.5" />
              }
              دانلود فیش
            </Button>
          )}
          <Button onClick={close} data-testid="payment-result-close">
            {succeeded ? 'باشه' : 'بستن'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
