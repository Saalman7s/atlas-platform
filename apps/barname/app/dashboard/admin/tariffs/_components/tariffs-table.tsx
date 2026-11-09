'use client'
// Source: apps/etebar/app/dashboard/users/_components/users-table.tsx (DataGrid + row actions pattern)

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { Card, CardHeader, CardTable, CardFooter, Button, KeenIcon, EmptyState } from '@atlas/ui'

type Tariff = { id: string; perUnitAmount: number; originCityId: string; destCityId: string; originCity: { id: string; name: string }; destCity: { id: string; name: string } }

function formatRial(amount: number) {
  return amount.toLocaleString('fa-IR') + ' ریال'
}

export function TariffsTable() {
  const qc = useQueryClient()
  const searchParams = useSearchParams()
  const page = parseInt(searchParams.get('page') || '1')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-tariffs', page],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), limit: '20' })
      const res = await fetch(`/api/admin/tariffs?${p}`)
      return res.json()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/admin/tariffs/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: (json) => {
      if (json.error) { toast.error(json.error); return }
      qc.invalidateQueries({ queryKey: ['admin-tariffs'] })
      toast.success('تعرفه حذف شد')
    },
  })

  const tariffs: Tariff[] = data?.data ?? []
  const total: number = data?.pagination?.total ?? 0
  const totalPages = Math.ceil(total / 20)

  return (
    <Card>
      <CardTable>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground text-xs">
              <th className="px-5 py-3 text-start font-medium">مبدأ</th>
              <th className="px-5 py-3 text-start font-medium">مقصد</th>
              <th className="px-5 py-3 text-start font-medium hidden sm:table-cell">مبلغ تعرفه</th>
              <th className="px-5 py-3 text-end font-medium">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}><td colSpan={4} className="px-5 py-3"><div className="h-4 bg-muted rounded animate-pulse" /></td></tr>
            )) : tariffs.map((t) => (
              <tr key={t.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-5 py-3 font-medium">{t.originCity.name}</td>
                <td className="px-5 py-3">{t.destCity.name}</td>
                <td className="px-5 py-3 hidden sm:table-cell" dir="ltr">{formatRial(t.perUnitAmount)}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/dashboard/admin/tariffs/${t.id}/edit`}>
                      <Button variant="ghost" size="sm" mode="icon"><KeenIcon icon="pencil" className="text-base" /></Button>
                    </Link>
                    <Button
                      variant="ghost" size="sm" mode="icon"
                      className="text-destructive hover:text-destructive"
                      disabled={deleteMutation.isPending}
                      onClick={() => { if (confirm(`تعرفه ${t.originCity.name}→${t.destCity.name} حذف شود؟`)) deleteMutation.mutate(t.id) }}
                    >
                      <KeenIcon icon="trash" className="text-base" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {!isLoading && tariffs.length === 0 && (
              <tr><td colSpan={4} className="p-4 mt-2">
                <EmptyState title="تعرفه‌ای یافت نشد" description="هنوز تعرفه‌ای ثبت نشده است" illustration="18" />
              </td></tr>
            )}
          </tbody>
        </table>
      </CardTable>
      {totalPages > 1 && (
        <CardFooter className="flex items-center justify-between py-4 px-5">
          <span className="text-sm text-muted-foreground">مجموع: {total} تعرفه</span>
          <div className="flex gap-1">
            <Link href={`?page=${page - 1}`}><Button variant="outline" size="sm" disabled={page <= 1}>قبلی</Button></Link>
            <Link href={`?page=${page + 1}`}><Button variant="outline" size="sm" disabled={page >= totalPages}>بعدی</Button></Link>
          </div>
        </CardFooter>
      )}
    </Card>
  )
}
