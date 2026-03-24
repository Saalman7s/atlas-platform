'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import { Phone, MapPin, Tag, Store, FileText, Edit2, Trash2, Power, MoreVertical } from 'lucide-react'
import { useSupplierList, useDeleteSupplier, useToggleSupplierStatus } from '@/hooks/use-suppliers'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

interface SupplierRow {
  id: string; name: string; code: string; ownerName: string | null
  category: string; phone: string | null; mobile: string | null
  city: string | null; isActive: boolean; commissionRate: string
  _count: { creditRequests: number; contracts: number }
}

const catAvatarColors: Record<string, string> = {
  ELECTRONICS: 'bg-warning/10 text-warning',
  CLOTHING: 'bg-info/10 text-info',
  FOOD: 'bg-success/10 text-success',
  HOME: 'bg-primary/10 text-primary',
}

function getColor(cat: string) {
  return catAvatarColors[cat] ?? 'bg-muted text-muted-foreground'
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="flex items-center justify-center size-16 rounded-full bg-accent mb-4">
        <Store className="size-7 text-muted-foreground" />
      </div>
      <h3 className="text-base font-semibold mb-1">هنوز تأمین‌کننده‌ای ثبت نشده</h3>
      <p className="text-sm text-muted-foreground mb-5 max-w-xs">اولین فروشگاه طرف قرارداد را اضافه کنید</p>
      <Link href="/dashboard/suppliers/new">
        <Button variant="primary" size="sm">افزودن تأمین‌کننده</Button>
      </Link>
    </div>
  )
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
      {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-xl" />)}
    </div>
  )

  if (items.length === 0) return <EmptyState />

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((s) => (
          <Card key={s.id} className="flex flex-col">
            <CardContent className="pt-7.5 pb-5 px-5 flex flex-col items-center gap-3 grow">
              <div className={`size-16 rounded-full flex items-center justify-center text-2xl font-bold ${getColor(s.category)}`}>
                <Store className="size-7" />
              </div>
              <div className="text-center">
                <Link href={`/dashboard/suppliers/${s.id}`} className="text-sm font-semibold text-mono hover:text-primary block leading-tight">
                  {s.name}
                </Link>
                <span className="text-xs text-muted-foreground mt-0.5 block">کد: {s.code}</span>
                {s.ownerName && <span className="text-xs text-secondary-foreground block">{s.ownerName}</span>}
              </div>
              <div className="w-full border border-dashed border-input rounded-lg px-3 py-2 grid gap-1.5">
                {(s.mobile || s.phone) && (
                  <div className="flex items-center gap-2 text-xs text-secondary-foreground">
                    <Phone className="size-3 shrink-0 text-muted-foreground" />
                    <span className="font-mono">{s.mobile ?? s.phone}</span>
                  </div>
                )}
                {s.city && (
                  <div className="flex items-center gap-2 text-xs text-secondary-foreground">
                    <MapPin className="size-3 shrink-0 text-muted-foreground" />
                    <span>{s.city}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-xs text-secondary-foreground">
                  <Tag className="size-3 shrink-0 text-muted-foreground" />
                  <span>کارمزد: {s.commissionRate}٪</span>
                </div>
              </div>
              <div className="flex items-center justify-between w-full gap-4">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-sm font-semibold">{s._count.creditRequests}</span>
                  <span className="text-xs text-muted-foreground">اعتبار</span>
                </div>
                <div className="w-px h-8 bg-border" />
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-sm font-semibold">{s._count.contracts}</span>
                  <span className="text-xs text-muted-foreground">قرارداد</span>
                </div>
              </div>
            </CardContent>
            <CardFooter className="justify-between px-5 py-3 border-t border-border gap-2">
              <Badge variant={s.isActive ? 'success' : 'secondary'} appearance="light" size="sm">
                {s.isActive ? 'فعال' : 'غیرفعال'}
              </Badge>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" mode="icon" className="size-7">
                    <MoreVertical className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link href={`/dashboard/suppliers/${s.id}/edit`}>
                      <Edit2 className="size-3.5 me-2" />ویرایش
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => toggleStatus.mutate({ id: s.id, isActive: !s.isActive })}>
                    <Power className="size-3.5 me-2" />{s.isActive ? 'غیرفعال کردن' : 'فعال کردن'}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => setConfirmId(s.id)}>
                    <Trash2 className="size-3.5 me-2" />حذف
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardFooter>
          </Card>
        ))}
      </div>

      {confirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-card rounded-xl border p-6 max-w-sm w-full mx-4 shadow-xl">
            <p className="font-semibold mb-2">حذف تأمین‌کننده</p>
            <p className="text-sm text-muted-foreground mb-5">آیا مطمئن هستید که می‌خواهید این فروشگاه را حذف کنید؟</p>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" size="sm" onClick={() => setConfirmId(null)}>انصراف</Button>
              <Button variant="destructive" size="sm" disabled={deleteSupplier.isPending}
                onClick={async () => { await deleteSupplier.mutateAsync(confirmId!); setConfirmId(null) }}>
                {deleteSupplier.isPending ? 'در حال حذف...' : 'حذف'}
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
