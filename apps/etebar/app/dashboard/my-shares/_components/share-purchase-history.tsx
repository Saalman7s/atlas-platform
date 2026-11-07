// Source: pattern from ~/projects/shaback/frontend/app/(protected)/workspace/billing/basic/components/invoicing.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ImageDown, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { formatNumber } from '@/lib/utils/format'

interface Purchase {
  id: string
  quantity: number
  totalAmount: string
  status: string
  paymentMethod: string
  paidAt: string | null
  createdAt: string
}

// وضعیت‌های دفتر سهامداران (SHAREHOLDER_REGISTER.md §۳.۲) هم این‌جا برچسب دارند — وگرنه
// ردیف تراکنش، نام خام انگلیسی وضعیت را نشان می‌داد (مثل «REFUNDED»)
const statusLabels: Record<string, string> = {
  PENDING: 'در انتظار پرداخت',
  AWAITING_APPROVAL: 'در انتظار تأیید',
  PAID: 'پرداخت‌شده',
  FAILED: 'ناموفق',
  CANCELLED: 'لغوشده',
  REJECTED: 'ردشده',
  REFUNDED: 'عودت وجه',
}

const statusVariants: Record<string, 'success' | 'warning' | 'destructive' | 'secondary' | 'info'> = {
  PENDING: 'warning',
  AWAITING_APPROVAL: 'warning',
  PAID: 'success',
  FAILED: 'destructive',
  CANCELLED: 'secondary',
  REJECTED: 'destructive',
  REFUNDED: 'info',
}

const paymentMethodLabels: Record<string, string> = {
  ZIBAL: 'پرداخت آنلاین',
  MANUAL_ADMIN: 'تخصیص دستی مدیر',
  DIVIDEND: 'سود سهام شما تا به امروز',
}

interface SharePurchaseHistoryProps {
  purchases: Purchase[]
  /** فقط N مورد اول نمایش داده بشه (برای ویجت خلاصه در صفحه‌ی اصلی) */
  limit?: number
  /** لینک «مشاهده همه‌ی تراکنش‌ها» در هدر کارت نمایش داده بشه */
  showViewAllLink?: boolean
}

/** ردیف کارمزد صدور سهام همیشه quantity=0 است (خرید/سود سهام/تخصیص دستی هیچ‌وقت quantity صفر ندارند) */
function isFeeRow(p: Purchase) {
  return p.quantity === 0 && p.paymentMethod === 'ZIBAL'
}

/** آیا این ردیف دکمه‌ی دانلود فیش دارد؟ (Security rule: PACK.md §"Security rule") */
function hasReceipt(p: Purchase) {
  return !isFeeRow(p) && p.paymentMethod === 'ZIBAL' && (p.status === 'PAID' || p.status === 'AWAITING_APPROVAL')
}

export function SharePurchaseHistory({ purchases, limit, showViewAllLink }: SharePurchaseHistoryProps) {
  const rows = limit ? purchases.slice(0, limit) : purchases
  // شناسه‌ی ردیفی که دانلودش در حال انجام است (null = هیچ‌کدام)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  async function downloadReceipt(p: Purchase) {
    if (downloadingId) return
    setDownloadingId(p.id)
    try {
      const res = await fetch(`/api/shares/purchases/${p.id}/receipt`)
      if (!res.ok) {
        toast.error('فیش این تراکنش در دسترس نیست')
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `فیش-پرداختی-${p.id}.png`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('فیش این تراکنش در دسترس نیست')
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <Card>
      <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center justify-between py-5 gap-2.5">
        <CardTitle>تاریخچه تراکنش‌ها</CardTitle>
        {showViewAllLink && (
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/my-shares/transactions">مشاهده همه</Link>
          </Button>
        )}
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-accent/60">
              <TableHead className="min-w-24 h-10">شرح</TableHead>
              <TableHead className="min-w-32 h-10">مبلغ (ریال)</TableHead>
              <TableHead className="min-w-32 h-10">روش پرداخت</TableHead>
              <TableHead className="min-w-24 text-end h-10">وضعیت</TableHead>
              <TableHead className="min-w-32 text-end h-10">تاریخ</TableHead>
              <TableHead className="w-10 h-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((p) => {
              const fee = isFeeRow(p)
              const receipt = hasReceipt(p)
              const loading = downloadingId === p.id
              return (
                <TableRow key={p.id}>
                  <TableCell className="text-sm text-foreground font-normal">
                    {fee ? 'کارمزد صدور سهام' : `${p.quantity.toLocaleString('fa-IR')} سهم`}
                  </TableCell>
                  <TableCell className="text-sm text-foreground font-normal" dir="ltr">{formatNumber(Number(p.totalAmount))}</TableCell>
                  <TableCell className="text-sm text-secondary-foreground font-normal">
                    <div className="flex items-center gap-1.5">
                      <span>{paymentMethodLabels[p.paymentMethod] ?? p.paymentMethod}</span>
                      {p.paymentMethod === 'ZIBAL' && (
                        <Badge size="sm" variant="secondary" appearance="outline">زیبال</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="lg:text-end">
                    <Badge variant={statusVariants[p.status] ?? 'secondary'} appearance="light">
                      {statusLabels[p.status] ?? p.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-secondary-foreground font-normal lg:text-end">
                    {toJalaliDateTime(p.createdAt)}
                  </TableCell>
                  <TableCell className="text-end">
                    {receipt && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!!downloadingId}
                        onClick={() => downloadReceipt(p)}
                        aria-label="دانلود فیش پرداختی"
                        title="دانلود فیش پرداختی"
                        className="size-8 p-0"
                      >
                        {loading
                          ? <Loader2 className="size-4 animate-spin" />
                          : <ImageDown className="size-4" />
                        }
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-secondary-foreground py-8">
                  هنوز تراکنشی ثبت نشده است
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
