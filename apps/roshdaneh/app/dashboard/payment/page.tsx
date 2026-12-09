'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Button, Card, CardContent } from '@atlas/ui'
import { ChevronLeft, CreditCard, Loader2, Receipt, RefreshCw, ShieldCheck } from 'lucide-react'

type Payment = {
  id: string
  amountRial: number
  status: 'PENDING' | 'PAID' | 'FAILED'
  refNumber: string | null
  description: string
  createdAt: string
  program: { id: string; title: string }
}
const labels: Record<Payment['status'], string> = { PENDING: 'در انتظار نتیجهٔ درگاه', PAID: 'پرداخت موفق', FAILED: 'ناموفق' }
const colors: Record<Payment['status'], string> = {
  PENDING: 'bg-amber-500/10 text-amber-700',
  PAID: 'bg-emerald-500/10 text-emerald-700',
  FAILED: 'bg-red-500/10 text-red-700',
}

export default function PaymentPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [gatewayReady, setGatewayReady] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [paymentResult, setPaymentResult] = useState<string | null>(null)

  const fetchPayments = useCallback(async () => {
    const response = await fetch('/api/itekaf/payments', { cache: 'no-store' })
    const body = await response.json() as { error?: string; payments?: Payment[]; gatewayReady?: boolean }
    if (!response.ok) throw new Error(body.error || 'دریافت سوابق پرداخت ممکن نشد.')
    return { payments: body.payments ?? [], gatewayReady: Boolean(body.gatewayReady) }
  }, [])

  useEffect(() => {
    let active = true
    void fetchPayments().then((data) => {
      if (active) {
        setPayments(data.payments)
        setGatewayReady(data.gatewayReady)
        const result = new URLSearchParams(window.location.search).get('result')
        if (result === 'success' || result === 'failed' || result === 'pending') setPaymentResult(result)
      }
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'ارتباط با سامانه برقرار نشد.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [fetchPayments])

  async function refreshPayments() {
    setLoading(true)
    setError('')
    try {
      const data = await fetchPayments()
      setPayments(data.payments)
      setGatewayReady(data.gatewayReady)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'دریافت سوابق پرداخت ممکن نشد.')
    } finally { setLoading(false) }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6" dir="rtl">
      <header className="flex items-center gap-3">
        <Link href="/dashboard" aria-label="بازگشت" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
        <div><h1 className="text-xl font-black">پرداخت‌ها</h1><p className="text-sm text-muted-foreground">پنل پرداخت اعتکاف با درگاه زیبالِ مشترک رشدانه و اعتبار</p></div>
        <Button size="sm" variant="outline" className="mr-auto" disabled={loading} onClick={() => void refreshPayments()}><RefreshCw className={`ml-1 size-4 ${loading ? 'animate-spin' : ''}`} />تازه‌سازی</Button>
      </header>

      <Card><CardContent className="flex items-start gap-3 p-4">
        <div className="rounded-lg bg-primary/10 p-2 text-primary"><ShieldCheck className="h-5 w-5" /></div>
        <div className="space-y-1"><p className="font-medium">پرداخت امن با زیبال</p><p className="text-sm text-muted-foreground">الگوی پرداخت و تأیید سمت سرور از اپ اعتبار استفاده می‌شود؛ پرداخت فقط از داخل برنامهٔ اعتکاف آغاز می‌شود.</p>{!gatewayReady && <p className="text-sm font-medium text-amber-700">کلید پذیرندهٔ زیبال در تنظیمات محرمانهٔ محیط رشدانه/اعتبار موجود نیست؛ درگاه هنوز فعال نشده است.</p>}</div>
      </CardContent></Card>

      {paymentResult && <p role="status" className={`rounded-lg p-3 text-sm font-medium ${paymentResult === 'success' ? 'bg-emerald-500/10 text-emerald-700' : paymentResult === 'pending' ? 'bg-amber-500/10 text-amber-700' : 'bg-red-500/10 text-red-700'}`}>{paymentResult === 'success' ? 'پرداخت با موفقیت تأیید شد.' : paymentResult === 'pending' ? 'نتیجهٔ درگاه هنوز قطعی نشده؛ سوابق پرداخت را کمی بعد تازه‌سازی کنید.' : 'پرداخت تأیید نشد. برای تلاش دوباره به ثبت‌نام اعتکاف برگردید.'}</p>}

      {error && <div role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
      {loading ? <div className="flex justify-center py-12"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div> : payments.length === 0 ? (
        <Card><CardContent className="space-y-3 p-8 text-center"><CreditCard className="mx-auto h-8 w-8 text-muted-foreground" /><p className="font-medium">هنوز پرداختی ثبت نشده است.</p><Button asChild variant="outline"><Link href="/dashboard/itekaf">مشاهدهٔ برنامه‌های اعتکاف</Link></Button></CardContent></Card>
      ) : <div className="space-y-3">{payments.map((payment) => (
        <Card key={payment.id}><CardContent className="flex flex-wrap items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10"><Receipt className="h-5 w-5 text-primary" /></div>
          <div className="min-w-0 flex-1"><p className="font-bold text-sm">{payment.program.title}</p><p className="text-xs text-muted-foreground">{new Date(payment.createdAt).toLocaleString('fa-IR')}</p>{payment.refNumber && <p className="text-xs text-muted-foreground">شمارهٔ مرجع: {payment.refNumber}</p>}</div>
          <div className="text-left"><p className="font-bold text-sm">{Math.round(payment.amountRial / 10).toLocaleString('fa-IR')} تومان</p><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${colors[payment.status]}`}>{labels[payment.status]}</span></div>
        </CardContent></Card>
      ))}</div>}
    </div>
  )
}
