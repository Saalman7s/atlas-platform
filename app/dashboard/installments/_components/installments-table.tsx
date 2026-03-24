'use client'

import { useState } from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useInstallmentList, useUpdateInstallmentStatus } from '@/hooks/use-installments'
import { EmptyState } from '@/components/common/empty-state'
import { InstallmentStatusBadge } from './installment-status-badge'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/utils/format'

interface InstallmentRow {
  id: string
  invoiceNumber: string
  invoiceDate: string
  installmentValue: string
  paidAmount: string
  installmentCount: number
  currentMonth: number
  status: string
  personnel: { id: string; firstName: string; lastName: string; personnelCode: string } | null
  supplier: { id: string; name: string; code: string } | null
}

function PayDialog({ item, onClose }: { item: InstallmentRow; onClose: () => void }) {
  const updateStatus = useUpdateInstallmentStatus()
  async function handlePay() {
    await updateStatus.mutateAsync({ id: item.id, status: 'PAID', paidAmount: Number(item.installmentValue), paidDate: new Date().toISOString() })
    onClose()
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card rounded-xl border border-border p-6 shadow-xl max-w-sm w-full mx-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-success/10 text-success flex items-center justify-center">
            <KeenIcon icon="check-circle" className="text-lg" />
          </div>
          <div>
            <h3 className="font-semibold">تأیید پرداخت قسط</h3>
            <p className="text-muted-foreground text-sm">قسط {item.currentMonth} — {formatNumber(Number(item.installmentValue))} ریال</p>
          </div>
        </div>
        <p className="text-sm mb-5">آیا پرداخت این قسط را تأیید می‌کنید؟</p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" size="sm" onClick={onClose} disabled={updateStatus.isPending}>انصراف</Button>
          <Button variant="primary" size="sm" onClick={handlePay} disabled={updateStatus.isPending}>
            {updateStatus.isPending ? 'در حال ثبت...' : 'تأیید پرداخت'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function InstallmentsTable({ overdueOnly }: { overdueOnly?: boolean }) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [payItem, setPayItem] = useState<InstallmentRow | null>(null)

  const page = parseInt(searchParams.get('page') || '1')
  const filters = {
    page,
    limit: 20,
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    overdue: overdueOnly,
  }
  const { data, isLoading } = useInstallmentList(filters)
  const items: InstallmentRow[] = data?.data?.items ?? []
  const pagination = data?.data?.pagination

  function goPage(p: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(p))
    router.push(`${pathname}?${params.toString()}`)
  }

  if (isLoading) {
    return (
      <div className="card">
        <div className="p-5 space-y-3">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
        </div>
      </div>
    )
  }

  if (!items.length) {
    return (
      <EmptyState
        title="هیچ قسطی یافت نشد"
        description="پس از ثبت معرفی‌نامه، اقساط به صورت خودکار ایجاد می‌شوند"
        illustration="1"
      />
    )
  }

  return (
    <>
      {payItem && <PayDialog item={payItem} onClose={() => setPayItem(null)} />}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                <th className="px-4 py-3 text-start font-semibold text-muted-foreground">#</th>
                <th className="px-4 py-3 text-start font-semibold text-muted-foreground">پرسنل</th>
                <th className="px-4 py-3 text-start font-semibold text-muted-foreground">تامین‌کننده</th>
                <th className="px-4 py-3 text-start font-semibold text-muted-foreground">شماره فاکتور</th>
                <th className="px-4 py-3 text-start font-semibold text-muted-foreground">مبلغ قسط (ریال)</th>
                <th className="px-4 py-3 text-start font-semibold text-muted-foreground">پیشرفت</th>
                <th className="px-4 py-3 text-start font-semibold text-muted-foreground">وضعیت</th>
                <th className="px-4 py-3 text-start font-semibold text-muted-foreground">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((item, idx) => (
                <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 text-muted-foreground">{(page - 1) * 20 + idx + 1}</td>
                  <td className="px-4 py-3 font-medium">
                    {item.personnel ? (
                      <Link href={`/dashboard/personnel/${item.personnel.id}`} className="hover:text-primary">
                        {item.personnel.firstName} {item.personnel.lastName}
                      </Link>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 text-sm">{item.supplier?.name ?? '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs">{item.invoiceNumber}</td>
                  <td className="px-4 py-3 font-mono">{formatNumber(Number(item.installmentValue))}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{item.currentMonth}/{item.installmentCount}</td>
                  <td className="px-4 py-3"><InstallmentStatusBadge status={item.status} /></td>
                  <td className="px-4 py-3">
                    {(item.status === 'PENDING' || item.status === 'OVERDUE') && (
                      <Button size="sm" variant="outline" onClick={() => setPayItem(item)}>
                        <KeenIcon icon="check" className="me-1" />
                        پرداخت
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <span className="text-sm text-muted-foreground">
              {pagination.total} قسط — صفحه {pagination.page} از {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => goPage(page - 1)}>قبلی</Button>
              <Button size="sm" variant="outline" disabled={page >= pagination.totalPages} onClick={() => goPage(page + 1)}>بعدی</Button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
