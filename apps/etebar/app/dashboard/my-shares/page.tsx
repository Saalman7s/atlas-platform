'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Card, CardContent, CardHeader } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { formatNumber } from '@/lib/utils/format'

interface ShareData {
  personnelId: string
  quantity: number
  unitPrice: number
  totalValue: string
  maxPurchasable: number
  purchases: {
    id: string
    quantity: number
    totalAmount: string
    status: string
    paymentMethod: string
    paidAt: string | null
    createdAt: string
  }[]
}

const statusLabels: Record<string, string> = {
  PENDING: 'در انتظار پرداخت',
  PAID: 'پرداخت‌شده',
  FAILED: 'ناموفق',
  CANCELLED: 'لغوشده',
}

export default function MySharesPage() {
  const { data: session } = useSession()
  const [buyQuantity, setBuyQuantity] = useState('1')

  const { data, isLoading } = useQuery<{ success: boolean; data: ShareData }>({
    queryKey: ['my-shares', session?.user?.id],
    queryFn: async () => {
      const res = await fetch('/api/shares/me')
      if (!res.ok) throw new Error('خطا در دریافت اطلاعات سهام')
      return res.json()
    },
    enabled: !!session,
  })

  const purchase = useMutation({
    mutationFn: async (quantity: number) => {
      const res = await fetch('/api/shares/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity }),
      })
      const result = await res.json()
      if (!res.ok || !result.success) throw new Error(result.error || 'خطا در ثبت خرید')
      return result.data as { paymentUrl: string }
    },
    onSuccess: (data) => {
      window.location.href = data.paymentUrl
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (isLoading) {
    return (
      <Container>
        <Skeleton className="h-64 w-full rounded-xl" />
      </Container>
    )
  }

  const share = data?.data

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>سهام تعاونی</ToolbarTitle>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader><h3 className="font-semibold">تعداد سهام فعلی</h3></CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-primary">{share?.quantity ?? 0} سهم</p>
              <p className="text-sm text-muted-foreground mt-1">
                ارزش تقریبی: {formatNumber(Number(share?.totalValue ?? 0))} ریال
              </p>
              <div className="mt-5 space-y-3 border-t border-border pt-4">
                <Label>تعداد سهم برای خرید</Label>
                <Input
                  type="number"
                  min={1}
                  max={share?.maxPurchasable ?? 0}
                  value={buyQuantity}
                  onChange={(e) => setBuyQuantity(e.target.value)}
                  dir="ltr"
                />
                <p className="text-xs text-muted-foreground">
                  حداکثر مجاز برای خرید الان: {share?.maxPurchasable ?? 0} سهم (هر سهم {formatNumber(share?.unitPrice ?? 1_000_000)} ریال)
                </p>
                <Button
                  variant="primary"
                  className="w-full"
                  disabled={!share || share.maxPurchasable === 0 || purchase.isPending}
                  onClick={() => purchase.mutate(Number(buyQuantity) || 1)}
                >
                  {purchase.isPending ? 'در حال انتقال به درگاه...' : 'خرید سهم و پرداخت'}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader><h3 className="font-semibold">تاریخچه خرید</h3></CardHeader>
            <CardContent>
              {!share?.purchases.length ? (
                <p className="text-sm text-muted-foreground text-center py-8">هنوز خریدی ثبت نشده است</p>
              ) : (
                <div className="space-y-2">
                  {share.purchases.map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm">
                      <div>
                        <div className="font-medium">{p.quantity} سهم — {formatNumber(Number(p.totalAmount))} ریال</div>
                        <div className="text-xs text-muted-foreground">{toJalaliDateTime(p.createdAt)}</div>
                      </div>
                      <span className={p.status === 'PAID' ? 'text-success' : p.status === 'PENDING' ? 'text-warning' : 'text-destructive'}>
                        {statusLabels[p.status] ?? p.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </Container>
    </>
  )
}
