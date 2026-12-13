'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button, Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, KeenIcon } from '@atlas/ui'
import { getPaymentStatusMessage, parseGatewayStatusCode, parsePaymentResult, type PaymentResult } from '@/bonyad/lib/payments/status'

export function PaymentResultDialog() {
  const searchParams = useSearchParams()
  const result = parsePaymentResult(searchParams.get('result'))
  const code = parseGatewayStatusCode(searchParams.get('code'))
  if (!result) return null
  return <PaymentResultContent key={`${result}:${code}`} result={result} code={code} />
}

function PaymentResultContent({ result, code }: { result: PaymentResult; code: number | null }) {
  const router = useRouter()
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null

  const succeeded = result === 'success'
  const pending = result === 'pending'
  const reason = getPaymentStatusMessage(code)

  function close() {
    setDismissed(true)
    const url = new URL(window.location.href)
    url.searchParams.delete('result')
    url.searchParams.delete('code')
    router.replace(url.pathname + (url.search ? url.search : ''))
  }

  return (
    <Dialog open onOpenChange={(next) => { if (!next) close() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{succeeded ? 'پرداخت موفق' : pending ? 'نتیجهٔ درگاه قطعی نیست' : 'پرداخت ناموفق'}</DialogTitle>
          <DialogDescription className="sr-only">نتیجهٔ پرداخت</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="flex items-start gap-3">
            <div
              className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                succeeded ? 'bg-success/10 text-success' : pending ? 'bg-warning/10 text-warning' : 'bg-destructive/10 text-destructive'
              }`}
            >
              <KeenIcon icon={succeeded ? 'check-circle' : 'information-2'} className="text-lg" />
            </div>
            <p className="text-sm text-secondary-foreground">
              {succeeded
                ? 'پرداخت شما با موفقیت تأیید شد. سوابق پرداخت را در این صفحه می‌بینید.'
                : pending
                  ? 'پاسخ درگاه هنوز قطعی نشده است. وضعیت را در سوابق پرداخت بررسی کنید.'
                  : reason
                    ? `${reason}. اگر مبلغی کسر شده است، شمارهٔ پیگیری بانک را برای بررسی نزد خود نگه دارید.`
                    : 'پرداخت در سامانه تأیید نشد. اگر مبلغی کسر شده است، شمارهٔ پیگیری بانک را برای بررسی نزد خود نگه دارید.'}
            </p>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button onClick={close}>{succeeded ? 'باشه' : 'بستن'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
