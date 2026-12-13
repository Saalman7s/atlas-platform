import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Button, Card, CardContent, Input, Label } from '@atlas/ui'
import { clubAccessWhere, getClubScope } from '@/bonyad/lib/clubs/access'
import { resolveAttendanceClubManager } from '@/bonyad/lib/clubs/attendance-membership'
import { db } from '@/bonyad/lib/db'
import { MemberPlacements } from './member-placements'

const PAGE_SIZE = 24
const roleLabels = { OWNER: 'مالک', MANAGER: 'مدیر', MEMBER: 'عضو' }

export default async function ClubRosterPage({ params, searchParams }: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ q?: string; page?: string }>
}) {
  const scope = await getClubScope()
  if (!scope) notFound()
  const [{ slug }, query] = await Promise.all([params, searchParams])
  const club = await db.growthClub.findFirst({ where: { ...clubAccessWhere(scope, true), slug }, select: { id: true, name: true } })
  if (!club || 'error' in await resolveAttendanceClubManager(db, scope, club.id)) notFound()

  const search = typeof query.q === 'string' ? query.q.trim().slice(0, 100) : ''
  const requestedPage = Number(query.page ?? 1)
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 1000 ? requestedPage : 1
  const [results, subdivisions] = await Promise.all([
    db.growthClubMember.findMany({
      where: {
        clubId: club.id, status: 'ACTIVE', user: {
          isActive: true, memberships: { some: { organizationId: scope.organizationId, active: true } },
          ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
        },
      },
      orderBy: [{ user: { name: 'asc' } }, { id: 'asc' }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE + 1,
      select: {
        id: true, role: true, user: { select: { name: true } },
        subdivisionMemberships: { orderBy: [{ subdivision: { name: 'asc' } }, { subdivisionId: 'asc' }], select: { subdivision: { select: { id: true, name: true } } } },
      },
    }),
    db.growthClubSubdivision.findMany({
      where: { clubId: club.id }, orderBy: [{ name: 'asc' }, { id: 'asc' }], select: { id: true, name: true },
    }),
  ])
  const base = `/dashboard/clubs/${encodeURIComponent(slug)}`
  const href = (nextPage: number) => `${base}/roster?${new URLSearchParams({ q: search, page: String(nextPage) })}`

  return <main className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-xl font-bold">تخصیص اعضای {club.name}</h1>
      <Link href={base} className="text-sm text-primary">بازگشت به باشگاه</Link>
    </header>
    {!subdivisions.length ? <p className="text-sm text-muted-foreground">برای تخصیص، ابتدا در صفحهٔ باشگاه یک بخش بسازید.</p> : <>
      <form className="flex flex-wrap items-end gap-2" action={`${base}/roster`}>
        <Label className="flex flex-col items-start gap-1" htmlFor="roster-search">نام عضو
          <Input id="roster-search" name="q" defaultValue={search} maxLength={100} type="search" />
        </Label>
        <Button size="sm" variant="outline">جست‌وجو</Button>
      </form>
      {results.length ? <ul className="space-y-3">
        {results.slice(0, PAGE_SIZE).map((member) => <li key={member.id}>
          <Card><CardContent className="space-y-3 p-4">
            <h2 className="font-bold">{member.user.name} <span className="text-sm font-normal text-muted-foreground">· {roleLabels[member.role]}</span></h2>
            <MemberPlacements clubId={club.id} membershipId={member.id} subdivisions={subdivisions} current={member.subdivisionMemberships.map(({ subdivision }) => subdivision)} />
          </CardContent></Card>
        </li>)}
      </ul> : <p className="text-sm text-muted-foreground">عضو فعالی با این معیار پیدا نشد.</p>}
      {(page > 1 || results.length > PAGE_SIZE) && <nav aria-label="صفحه‌های اعضا" className="flex gap-2">
        {page > 1 && <Button asChild size="sm" variant="outline"><Link href={href(page - 1)}>صفحهٔ قبل</Link></Button>}
        {results.length > PAGE_SIZE && page < 1000 && <Button asChild size="sm" variant="outline"><Link href={href(page + 1)}>صفحهٔ بعد</Link></Button>}
      </nav>}
    </>}
  </main>
}
