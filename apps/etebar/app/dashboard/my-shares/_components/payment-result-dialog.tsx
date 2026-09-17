'use client'

import { useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTenantName } from '@/hooks/use-tenant-name'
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
export function PaymentResultDialog({ awaitingApproval = false }: { awaitingApproval?: boolean }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const org = useTenantName()
  const payment = searchParams.get('payment')
  const [dismissed, setDismissed] = useState(false)

  if (payment !== 'success' && payment !== 'failed') return null

  const succeeded = payment === 'success'
  const open = !dismissed

  function close() {
    setDismissed(true)
    router.replace(pathname)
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
                  ? `پرداخت شما با موفقیت انجام شد. درخواست عضویت شما برای تأیید به ${org} ارسال شد؛ پس از تأیید، شمارهٔ عضویت صادر و سهام به موجودی شما اضافه می‌شود.`
                  : 'پرداخت شما با موفقیت انجام شد و سهام خریداری‌شده به موجودی شما اضافه شد.'
                : 'پرداخت انجام نشد و مبلغی از حساب شما کسر نشده است. اگر مبلغ کسر شده باشد، طی ۷۲ ساعت به‌صورت خودکار بازمی‌گردد. می‌توانید دوباره تلاش کنید.'}
            </p>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button onClick={close} data-testid="payment-result-close">
            {succeeded ? 'باشه' : 'بستن'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
