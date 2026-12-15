import Link from 'next/link'
import { Button, Card, CardContent } from '@atlas/ui'
import { canAccessOrganization, clubAccessWhere, clubCreate, directoryView, getClubScope, hasApprovedOrganizationAccess } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { OrganizationClubMembership } from './organization-club-membership'

const PAGE_SIZE = 24

export default async function OrganizationClubsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const scope = await getClubScope()
  const rawPage = Number((await searchParams).page ?? 1)
  const page = Number.isSafeInteger(rawPage) && rawPage >= 1 && rawPage <= 1000 ? rawPage : 1
  if (!scope) return <main className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">
    <h1 className="text-xl font-bold">باشگاه‌های مجموعه</h1>
    <p>برای مشاهدهٔ باشگاه‌ها یک مجموعه با عضویت فعال انتخاب کنید.</p>
    <Link className="text-primary" href="/dashboard/roshdaneh/clubs">باشگاه‌های اجتماعی</Link>
  </main>

  const admin = canAccessOrganization(scope, clubCreate)
  const [results, canApply] = await Promise.all([
    db.growthClub.findMany({
      where: clubAccessWhere(scope, directoryView),
      orderBy: [{ name: 'asc' }, { id: 'asc' }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE + 1,
      select: {
        id: true, slug: true, name: true, summary: true, category: true, status: true,
        members: { where: { userId: scope.userId }, take: 1, select: { status: true } },
        _count: { select: { members: { where: { status: 'ACTIVE', user: { isActive: true } } } } },
      },
    }),
    admin || hasApprovedOrganizationAccess(scope.userId, scope.organizationId),
  ])
  const clubs = results.slice(0, PAGE_SIZE)
  const href = '/dashboard/roshdaneh/clubs/organization'

  return <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-bold">باشگاه‌های مجموعه</h1>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" asChild><Link href="/dashboard/messages">پیام‌های باشگاه</Link></Button>
        <Button variant="outline" asChild><Link href="/dashboard/roshdaneh/clubs">باشگاه‌های اجتماعی</Link></Button>
        {admin && <Button asChild><Link href="/dashboard/roshdaneh/attendance">مدیریت باشگاه و حضور و غیاب</Link></Button>}
      </div>
    </header>
    {!clubs.length && <p className="rounded-xl border p-5 text-muted-foreground">باشگاهی در این صفحه وجود ندارد.</p>}
    <ul className="grid gap-3 sm:grid-cols-2">
      {clubs.map((club) => <li key={club.id}>
        <Card className="h-full"><CardContent className="space-y-3 p-4">
          <h2 className="font-bold">{club.name}</h2>
          <p className="break-words text-sm text-muted-foreground">{club.summary}</p>
          <p className="text-sm">{club._count.members.toLocaleString('fa-IR')} عضو فعال</p>
          {admin || club.members[0]?.status === 'ACTIVE'
            ? <Button size="sm" variant="outline" asChild><Link href={`/dashboard/clubs/${encodeURIComponent(club.slug)}`}>مشاهدهٔ {club.name}</Link></Button>
            : <OrganizationClubMembership clubId={club.id} status={club.members[0]?.status ?? null} canApply={canApply && club.status === 'OPEN'} />}
        </CardContent></Card>
      </li>)}
    </ul>
    {(page > 1 || results.length > PAGE_SIZE) && <nav aria-label="صفحه‌های باشگاه‌ها" className="flex gap-2">
      {page > 1 && <Button variant="outline" asChild><Link href={`${href}?page=${page - 1}`}>صفحهٔ قبل</Link></Button>}
      {results.length > PAGE_SIZE && page < 1000 && <Button variant="outline" asChild><Link href={`${href}?page=${page + 1}`}>صفحهٔ بعد</Link></Button>}
    </nav>}
  </main>
}
