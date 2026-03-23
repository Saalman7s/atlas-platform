'use client'

import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { Phone, Building2, Briefcase } from 'lucide-react'
import { usePersonnelList } from '@/hooks/use-personnel'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusBadge } from './status-badge'
import { employmentTypeLabels } from '@/lib/constants/personnel'
import { PersonnelActions } from './personnel-actions'

interface PersonnelRow {
  id: string
  personnelCode: string
  firstName: string
  lastName: string
  mobile: string
  department: string | null
  employmentType: string
  status: string
  maxCredit: string | null
}

const avatarColors = [
  'bg-primary/10 text-primary',
  'bg-success/10 text-success',
  'bg-warning/10 text-warning',
  'bg-violet-500/10 text-violet-500',
  'bg-info/10 text-info',
]

function getInitials(first: string, last: string) {
  return `${first.charAt(0)}${last.charAt(0)}`
}

export function PersonnelCards() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const page = Number(searchParams.get('page') ?? '1')
  const limit = Number(searchParams.get('limit') ?? '20')
  const queryParams = {
    page, limit,
    search: searchParams.get('search') ?? undefined,
    status: searchParams.get('status') ?? undefined,
    department: searchParams.get('department') ?? undefined,
    employmentType: searchParams.get('employmentType') ?? undefined,
  }

  const { data, isLoading } = usePersonnelList(queryParams)
  const items: PersonnelRow[] = data?.data?.items ?? []
  const pag = data?.data?.pagination ?? { page: 1, limit: 20, total: 0, totalPages: 1 }

  function setPage(p: number) {
    const sp = new URLSearchParams(searchParams.toString())
    sp.set('page', String(p))
    router.push(`${pathname}?${sp}`)
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-48 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
        <span className="text-5xl">👥</span>
        <p className="text-sm">پرسنلی یافت نشد</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {items.map((item, idx) => (
          <Card key={item.id} className="flex flex-col">
            <CardContent className="p-5 flex flex-col gap-4 h-full">
              <div className="flex items-start justify-between">
                <div className={`size-12 rounded-full flex items-center justify-center text-lg font-semibold ${avatarColors[idx % avatarColors.length]}`}>
                  {getInitials(item.firstName, item.lastName)}
                </div>
                <PersonnelActions id={item.id} name={`${item.firstName} ${item.lastName}`} />
              </div>
              <div>
                <Link href={`/dashboard/personnel/${item.id}`} className="font-semibold text-sm hover:text-primary leading-tight block">
                  {item.firstName} {item.lastName}
                </Link>
                <p className="text-xs text-muted-foreground mt-0.5">کد پرسنلی: {item.personnelCode}</p>
              </div>
              <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                {item.mobile && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="size-3 shrink-0" />
                    <span className="font-mono">{item.mobile}</span>
                  </div>
                )}
                {item.department && (
                  <div className="flex items-center gap-1.5">
                    <Building2 className="size-3 shrink-0" />
                    <span>{item.department}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <Briefcase className="size-3 shrink-0" />
                  <span>{employmentTypeLabels[item.employmentType] ?? item.employmentType}</span>
                </div>
              </div>
              <div className="mt-auto pt-3 border-t border-border flex items-center justify-between">
                <StatusBadge status={item.status} />
                {item.maxCredit && (
                  <span className="text-xs font-mono text-muted-foreground">{Number(item.maxCredit).toLocaleString('fa')} ﷼</span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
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
