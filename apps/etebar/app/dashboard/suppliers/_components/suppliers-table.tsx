'use client'

import { useState } from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useSupplierList, useDeleteSupplier, useToggleSupplierStatus } from '@/hooks/use-suppliers'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'

interface SupplierRow {
  id: string
  name: string
  code: string
  ownerName: string | null
  category: string
  phone: string | null
  mobile: string | null
  city: string | null
  province: string | null
  isActive: boolean
  commissionRate: string
  _count: { credits: number }
}

function DeleteDialog({ supplier, onClose }: { supplier: SupplierRow; onClose: () => void }) {
  const deleteSupplier = useDeleteSupplier()
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card rounded-xl border border-border p-6 shadow-xl max-w-sm w-full mx-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
            <KeenIcon icon="trash" className="text-lg" />
          </div>
          <div>
            <h3 className="font-semibold">حذف فروشگاه</h3>
            <p className="text-muted-foreground text-sm">{supplier.name}</p>
          </div>
        </div>
        <p className="text-sm mb-5">آیا مطمئن هستید؟ در صورت وجود اعتبار مرتبط امکان حذف وجود ندارد.</p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" size="sm" onClick={onClose} disabled={deleteSupplier.isPending}>انصراف</Button>
          <Button variant="destructive" size="sm" onClick={async () => { await deleteSupplier.mutateAsync(supplier.id); onClose() }} disabled={deleteSupplier.isPending}>
            {deleteSupplier.isPending ? 'در حال حذف...' : 'حذف'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function SuppliersTable() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [deleteTarget, setDeleteTarget] = useState<SupplierRow | null>(null)
  const toggleStatus = useToggleSupplierStatus()

  const page = parseInt(searchParams.get('page') || '1')
  const { data, isLoading } = useSupplierList({
    page,
    limit: 20,
    search: searchParams.get('search') || '',
    isActive: searchParams.get('isActive') === 'true' ? true : searchParams.get('isActive') === 'false' ? false : '',
    category: searchParams.get('category') || '',
  })
  const items: SupplierRow[] = data?.data?.items ?? []
  const pagination = data?.data?.pagination

  function goPage(p: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(p))
    router.push(`${pathname}?${params.toString()}`)
  }

  if (isLoading) {
    return <div className="space-y-3">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
  }

  if (!items.length) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        <KeenIcon icon="shop" className="text-4xl mb-3 mx-auto block" />
        <p className="font-medium">هیچ فروشگاهی یافت نشد</p>
        <Link href="/dashboard/suppliers/new">
          <Button variant="primary" size="sm" className="mt-3">افزودن فروشگاه</Button>
        </Link>
      </div>
    )
  }

  return (
    <>
      {deleteTarget && <DeleteDialog supplier={deleteTarget} onClose={() => setDeleteTarget(null)} />}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">#</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">نام فروشگاه</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">کد</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">دسته‌بندی</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">شهر</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">موبایل</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">اعتبارات</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">وضعیت</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((s, idx) => (
              <tr key={s.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3 text-muted-foreground">{(page - 1) * 20 + idx + 1}</td>
                <td className="px-4 py-3">
                  <div className="font-medium">{s.name}</div>
                  {s.ownerName && <div className="text-xs text-muted-foreground">{s.ownerName}</div>}
                </td>
                <td className="px-4 py-3 font-mono text-xs">{s.code}</td>
                <td className="px-4 py-3"><Badge variant="secondary">{s.category}</Badge></td>
                <td className="px-4 py-3 text-muted-foreground text-xs">{s.city ?? '—'}{s.province && ` / ${s.province}`}</td>
                <td className="px-4 py-3 text-xs font-mono">{s.mobile ?? s.phone ?? '—'}</td>
                <td className="px-4 py-3 text-center">
                  <Badge variant={s._count.credits > 0 ? 'info' : 'outline'}>{s._count.credits}</Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={s.isActive ? 'success' : 'secondary'}>{s.isActive ? 'فعال' : 'غیرفعال'}</Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <Link href={`/dashboard/suppliers/${s.id}/edit`}>
                      <Button size="sm" variant="ghost" aria-label="ویرایش">
                        <KeenIcon icon="pencil" className="text-sm" />
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleStatus.mutateAsync({ id: s.id, isActive: !s.isActive })}
                      aria-label={s.isActive ? 'غیرفعال کردن' : 'فعال کردن'}
                    >
                      <KeenIcon icon={s.isActive ? 'eye-slash' : 'eye'} className="text-sm" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(s)} aria-label="حذف">
                      <KeenIcon icon="trash" className="text-sm text-destructive" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border mt-2">
            <span className="text-sm text-muted-foreground">
              {pagination.total} فروشگاه — صفحه {pagination.page} از {pagination.totalPages}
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
