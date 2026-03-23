'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import { Phone, MapPin, Tag, Edit2, Trash2, Power } from 'lucide-react'
import { useSupplierList, useDeleteSupplier, useToggleSupplierStatus } from '@/hooks/use-suppliers'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { KeenIcon } from '@/components/ui/keenicons'

interface SupplierRow {
  id: string; name: string; code: string; ownerName: string | null
  category: string; phone: string | null; mobile: string | null
  city: string | null; isActive: boolean; commissionRate: string
  _count: { creditRequests: number; contracts: number }
}

const catColors: Record<string, string> = {
  ELECTRONICS: 'bg-primary/10 text-primary',
  CLOTHING: 'bg-violet-500/10 text-violet-500',
  FOOD: 'bg-success/10 text-success',
  HOME: 'bg-warning/10 text-warning',
}

export function SupplierCards() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const deleteSupplier = useDeleteSupplier()
  const toggleStatus = useToggleSupplierStatus()

  const page = Number(searchParams.get('page') ?? '1')
  const queryParams = {
    page, limit: 20,
    search: searchParams.get('search') ?? undefined,
    category: searchParams.get('category') ?? undefined,
    isActive: searchParams.get('isActive') === 'true' ? true : searchParams.get('isActive') === 'false' ? false : undefined,
  }

  const { data, isLoading } = useSupplierList(queryParams)
  const items: SupplierRow[] = data?.data?.items ?? []
  const pag = data?.data?.pagination ?? { page: 1, totalPages: 1 }

  function setPage(p: number) {
    const sp = new URLSearchParams(searchParams.toString())
    sp.set('page', String(p))
    router.push(`${pathname}?${sp}`)
  }

  if (isLoading) return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-52 rounded-xl" />)}
    </div>
  )

  if (items.length === 0) return (
    <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
      <span className="text-5xl">🏪</span>
      <p className="text-sm">تأمین‌کننده‌ای یافت نشد</p>
    </div>
  )

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((s) => (
          <Card key={s.id} className="flex flex-col">
            <CardContent className="p-5 flex flex-col gap-3 h-full">
              <div className="flex items-start justify-between gap-2">
                <div className={`size-11 rounded-xl flex items-center justify-center text-lg font-bold ${catColors[s.category] ?? 'bg-muted text-muted-foreground'}`}>
                  <KeenIcon icon="shop" className="text-xl" />
                </div>
                <div className="flex items-center gap-1">
                  <Link href={`/dashboard/suppliers/${s.id}/edit`}>
                    <Button variant="ghost" size="sm" mode="icon" className="size-7"><Edit2 className="size-3.5" /></Button>
                  </Link>
                  <Button variant="ghost" size="sm" mode="icon" className="size-7"
                    onClick={() => toggleStatus.mutate({ id: s.id, isActive: !s.isActive })}>
                    <Power className={`size-3.5 ${s.isActive ? 'text-success' : 'text-muted-foreground'}`} />
                  </Button>
                  <Button variant="ghost" size="sm" mode="icon" className="size-7 hover:text-destructive"
                    onClick={() => setConfirmId(s.id)}>
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>

              <div>
                <p className="font-semibold text-sm">{s.name}</p>
                <p className="text-xs text-muted-foreground">کد: {s.code}</p>
              </div>

              <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                {(s.mobile || s.phone) && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="size-3 shrink-0" />
                    <span className="font-mono">{s.mobile ?? s.phone}</span>
                  </div>
                )}
                {s.city && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="size-3 shrink-0" />
                    <span>{s.city}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <Tag className="size-3 shrink-0" />
                  <span>کارمزد: {s.commissionRate}٪</span>
                </div>
              </div>

              <div className="mt-auto pt-3 border-t border-border flex items-center justify-between">
                <Badge variant={s.isActive ? 'success' : 'secondary'} appearance="light" size="sm">
                  {s.isActive ? 'فعال' : 'غیرفعال'}
                </Badge>
                <span className="text-xs text-muted-foreground">{s._count.creditRequests} اعتبار</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {confirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-card rounded-xl border p-6 max-w-sm w-full mx-4">
            <p className="font-semibold mb-2">حذف تأمین‌کننده</p>
            <p className="text-sm text-muted-foreground mb-5">آیا مطمئن هستید؟</p>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" size="sm" onClick={() => setConfirmId(null)}>انصراف</Button>
              <Button variant="destructive" size="sm" disabled={deleteSupplier.isPending}
                onClick={async () => { await deleteSupplier.mutateAsync(confirmId!); setConfirmId(null) }}>
                {deleteSupplier.isPending ? '...' : 'حذف'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {pag.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={pag.page <= 1} onClick={() => setPage(pag.page - 1)}>قبلی</Button>
          <span className="text-sm text-muted-foreground">{pag.page} از {pag.totalPages}</span>
          <Button variant="outline" size="sm" disabled={pag.page >= pag.totalPages} onClick={() => setPage(pag.page + 1)}>بعدی</Button>
        </div>
      )}
    </div>
  )
}
