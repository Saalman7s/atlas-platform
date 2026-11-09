// Source: apps/etebar/app/dashboard/suppliers/_components/suppliers-table.tsx — plain CRUD on DispatchTrip
'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { useUrlFilterUpdater } from '@atlas/ui'
import { formatJalali } from '@atlas/persian-date'

interface DispatchTrip {
  id: string
  vehicle: string
  driverName: string
  tripDate: string
  createdAt: string
}

interface DeleteDialogProps {
  trip: DispatchTrip
  onClose: () => void
}

function DeleteDialog({ trip, onClose }: DeleteDialogProps) {
  const qc = useQueryClient()
  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/dispatch/${id}`, { method: 'DELETE' }).then((r) => r.json()),
    onSuccess: (json) => {
      if (json.error) { toast.error(json.error); return }
      qc.invalidateQueries({ queryKey: ['dispatch-trips'] })
      toast.success('اعزام حذف شد')
      onClose()
    },
    onError: () => toast.error('خطا در حذف اعزام'),
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card rounded-xl border border-border p-6 shadow-xl max-w-sm w-full mx-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
            <KeenIcon icon="trash" className="text-lg" />
          </div>
          <div>
            <h3 className="font-semibold">حذف اعزام</h3>
            <p className="text-muted-foreground text-sm">{trip.vehicle}</p>
          </div>
        </div>
        <p className="text-sm mb-5">آیا مطمئن هستید که می‌خواهید این اعزام را حذف کنید؟</p>
        <div className="flex gap-3 justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={deleteMutation.isPending}
          >
            انصراف
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => deleteMutation.mutateAsync(trip.id)}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? 'در حال حذف...' : 'حذف'}
          </Button>
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'

export function DispatchTable() {
  const searchParams = useSearchParams()
  const updateFilter = useUrlFilterUpdater()
  const [deleteTarget, setDeleteTarget] = useState<DispatchTrip | null>(null)

  const page = parseInt(searchParams.get('page') || '1')

  const { data, isLoading } = useQuery({
    queryKey: ['dispatch-trips', page],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), limit: '20' })
      const res = await fetch(`/api/dispatch?${p}`)
      return res.json()
    },
  })

  const items: DispatchTrip[] = data?.data?.items ?? []
  const pagination = data?.data?.pagination

  function goPage(p: number) {
    updateFilter('page', String(p))
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  if (!items.length) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        <KeenIcon icon="truck" className="text-4xl mb-3 mx-auto block" />
        <p className="font-medium">هیچ اعزامی ثبت نشده است</p>
      </div>
    )
  }

  return (
    <>
      {deleteTarget && (
        <DeleteDialog trip={deleteTarget} onClose={() => setDeleteTarget(null)} />
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">#</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">مشخصات خودرو</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">نام راننده</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">تاریخ اعزام</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">ثبت‌شده در</th>
              <th className="px-4 py-3 text-start font-semibold text-muted-foreground">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((trip, idx) => (
              <tr key={trip.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3 text-muted-foreground">{(page - 1) * 20 + idx + 1}</td>
                <td className="px-4 py-3 font-medium">{trip.vehicle}</td>
                <td className="px-4 py-3">{trip.driverName}</td>
                <td className="px-4 py-3 text-sm">{formatJalali(trip.tripDate)}</td>
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {formatJalali(trip.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDeleteTarget(trip)}
                    aria-label="حذف"
                  >
                    <KeenIcon icon="trash" className="text-sm text-destructive" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border mt-2">
            <span className="text-sm text-muted-foreground">
              {pagination.total} اعزام — صفحه {pagination.page} از {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => goPage(page - 1)}
              >
                قبلی
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= pagination.totalPages}
                onClick={() => goPage(page + 1)}
              >
                بعدی
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
