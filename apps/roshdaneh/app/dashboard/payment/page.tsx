'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Button, Card, CardContent, Container, Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle,
} from '@atlas/ui'
import { CreditCard, Loader2, RefreshCw, ShieldCheck } from 'lucide-react'
import { PaymentResultDialog } from './_components/payment-result-dialog'
import { PaymentStatusBadge } from './_components/payment-status'

type Payment = {
  id: string
  amountRial: number
  status: 'PENDING' | 'PAID' | 'FAILED'
  refNumber: string | null
  description: string
  createdAt: string
  program: { id: string; title: string } | null
}

const formatToman = (rial: number) => `${Math.round(rial / 10).toLocaleString('fa-IR')} تومان`

export default function PaymentPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [gatewayReady, setGatewayReady] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchPayments = useCallback(async () => {
    const response = await fetch('/api/itekaf/payments', { cache: 'no-store' })
    const body = await response.json() as { error?: string; payments?: Payment[]; gatewayReady?: boolean }
    if (!response.ok) throw new Error(body.error || 'دریافت سوابق پرداخت ممکن نشد.')
    return { payments: body.payments ?? [], gatewayReady: Boolean(body.gatewayReady) }
  }, [])

  useEffect(() => {
    let active = true
    void fetchPayments()
      .then((data) => {
        if (active) {
          setPayments(data.payments)
          setGatewayReady(data.gatewayReady)
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'ارتباط با سامانه برقرار نشد.')
      })
      .finally(() => { if (active) setLoading(false) })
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
    } finally {
      setLoading(false)
    }
  }

  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>پرداخت‌ها</ToolbarTitle>
        </ToolbarHeading>
        <ToolbarActions>
          <Button size="sm" variant="outline" disabled={loading} onClick={() => void refreshPayments()}>
            <RefreshCw className={`me-1.5 size-4 ${loading ? 'animate-spin' : ''}`} />
            تازه‌سازی
          </Button>
        </ToolbarActions>
      </Toolbar>

      <Container>
        <PaymentResultDialog />

        <Card>
          <CardContent className="flex items-start gap-3 p-4">
            <div className="rounded-lg bg-primary/10 p-2 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="font-medium">پرداخت امن با زیبال</p>
              <p className="text-sm text-muted-foreground">
                الگوی پرداخت و تأیید سمت سرور از اپ اعتبار استفاده می‌شود؛ پرداخت فقط از داخل برنامهٔ اعتکاف آغاز می‌شود.
              </p>
              {!gatewayReady && (
                <p className="text-sm font-medium text-amber-700">
                  کلید پذیرندهٔ زیبال در تنظیمات محرمانهٔ محیط رشدانه/اعتبار موجود نیست؛ درگاه هنوز فعال نشده است.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {error && <div role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
          </div>
        ) : payments.length === 0 ? (
          <Card>
            <CardContent className="space-y-3 p-8 text-center">
              <CreditCard className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="font-medium">هنوز پرداختی ثبت نشده است.</p>
              <Button asChild variant="outline">
                <Link href="/dashboard/itekaf">مشاهدهٔ برنامه‌های اعتکاف</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>برنامه</TableHead>
                    <TableHead>مبلغ</TableHead>
                    <TableHead>وضعیت</TableHead>
                    <TableHead>شمارهٔ مرجع</TableHead>
                    <TableHead>تاریخ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-medium">{payment.program?.title ?? payment.description}</TableCell>
                      <TableCell>{formatToman(payment.amountRial)}</TableCell>
                      <TableCell>
                        <PaymentStatusBadge status={payment.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{payment.refNumber ?? '—'}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(payment.createdAt).toLocaleString('fa-IR')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </Container>
    </Container>
  )
}
