'use client'

import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { Phone, Building2, Briefcase, CreditCard, MoreVertical } from 'lucide-react'
import { usePersonnelList } from '@/hooks/use-personnel'
import { Card, CardContent, CardFooter } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { StatusBadge } from './status-badge'
import { employmentTypeLabels } from '@/lib/constants/personnel'
import { PersonnelActions } from './personnel-actions'
import { EmptyState } from '@atlas/ui'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@atlas/ui'
import { AttendanceBadge, RosterBadge } from './roster-badges'
import { IdentityBadge } from './identity-badge'
import type { AttendanceStatus, RosterListType, RosterStatus } from '@/lib/personnel/roster-import/types'
import type { IdentityStatus } from '@/lib/identity/status'

interface PersonnelRow {
  id: string
  personnelCode: string
  firstName: string
  lastName: string
  mobile: string
  department: string | null
  employmentType: string
  status: string
  creditStatus: string | null
  monthlyLimit: string | null
  rosterStatus: RosterStatus
  rosterListType: RosterListType | null
  attendanceStatus: AttendanceStatus
  identityStatus: IdentityStatus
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
    roster: searchParams.get('roster') ?? undefined,
    attendance: searchParams.get('attendance') ?? undefined,
    identity: searchParams.get('identity') ?? undefined,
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
          <Skeleton key={i} className="h-64 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (items.length === 0) return (
    <EmptyState
      title="هنوز پرسنلی ثبت نشده"
      description="برای شروع، اولین پرسنل را اضافه کنید"
      illustration="11"
      actionLabel="افزودن اولین پرسنل"
      actionHref="/dashboard/personnel/create"
    />
  )

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {items.map((item, idx) => (
          <Card key={item.id} className="flex flex-col">
            <CardContent className="pt-7.5 pb-5 px-5 flex flex-col items-center gap-3 grow">
              <div className="relative">
                <div className={`size-16 rounded-full flex items-center justify-center text-xl font-semibold ${avatarColors[idx % avatarColors.length]}`}>
                  {getInitials(item.firstName, item.lastName)}
                </div>
                <span className={`absolute bottom-0.5 end-0 size-3 rounded-full ring-2 ring-background ${item.status === 'ACTIVE' ? 'bg-success' : 'bg-muted-foreground'}`} />
              </div>
              <div className="text-center">
                <Link href={`/dashboard/personnel/${item.id}`} className="text-sm font-semibold text-mono hover:text-primary leading-tight block">
                  {item.firstName} {item.lastName}
                </Link>
                <span className="text-xs text-muted-foreground mt-0.5 block">کد: {item.personnelCode}</span>
                <div className="flex items-center justify-center gap-1.5 mt-2 flex-wrap" data-testid={`personnel-card-roster-${item.id}`}>
                  <RosterBadge rosterStatus={item.rosterStatus} rosterListType={item.rosterListType} />
                  <AttendanceBadge attendanceStatus={item.attendanceStatus} />
                  <IdentityBadge status={item.identityStatus} />
                </div>
              </div>
              <div className="w-full grid grid-cols-1 gap-2 mt-1">
                <div className="border border-dashed border-input rounded-lg px-3 py-2 grid grid-cols-1 gap-1.5">
                  {item.mobile && (
                    <div className="flex items-center gap-2 text-xs text-secondary-foreground">
                      <Phone className="size-3 shrink-0 text-muted-foreground" />
                      <span className="font-mono">{item.mobile}</span>
                    </div>
                  )}
                  {item.department && (
                    <div className="flex items-center gap-2 text-xs text-secondary-foreground">
                      <Building2 className="size-3 shrink-0 text-muted-foreground" />
                      <span>{item.department}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-xs text-secondary-foreground">
                    <Briefcase className="size-3 shrink-0 text-muted-foreground" />
                    <span>{employmentTypeLabels[item.employmentType] ?? item.employmentType}</span>
                  </div>
                  {item.monthlyLimit && (
                    <div className="flex items-center gap-2 text-xs text-secondary-foreground">
                      <CreditCard className="size-3 shrink-0 text-muted-foreground" />
                      <span className="font-mono">{Number(item.monthlyLimit).toLocaleString('fa-IR')} ﷼</span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
            <CardFooter className="justify-between px-5 py-3 border-t border-border gap-2">
              {(() => {
                const map: Record<string, { label: string; variant: 'success' | 'warning' | 'info' | 'destructive' | 'secondary' }> = {
                  APPROVED:         { label: 'فعال',       variant: 'success' },
                  PENDING:          { label: 'در انتظار',   variant: 'warning' },
                  FINANCIAL_REVIEW: { label: 'بررسی مالی', variant: 'info' },
                  REJECTED:         { label: 'رد شده',      variant: 'destructive' },
                  CANCELLED:        { label: 'لغو شده',     variant: 'secondary' },
                }
                const s = item.creditStatus
                const { label, variant } = (s && map[s]) ? map[s] : { label: 'بدون پرونده', variant: 'secondary' as const }
                return <Badge variant={variant}>{label}</Badge>
              })()}
              <PersonnelActions id={item.id} name={`${item.firstName} ${item.lastName}`} />
            </CardFooter>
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
