import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { ArrowRight, CalendarDays, MapPin, Users } from 'lucide-react'
import { canAccessClub, clubAccessWhere, getClubScope, membershipManage, subdivisionRosterView } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import ClubActions from './club-actions'

const roleLabel: Record<string, string> = { OWNER: 'مالک باشگاه', MANAGER: 'مدیر باشگاه', MEMBER: 'عضو' }
const statusLabel: Record<string, string> = { OPEN: 'باز برای عضویت', FULL: 'تکمیل ظرفیت', CLOSED: 'بسته', ARCHIVED: 'بایگانی‌شده' }

function faDate(value: Date) {
  return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'long' }).format(value)
}

export default async function ClubProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const scope = await getClubScope()
  if (!scope) notFound()
  const club = await db.growthClub.findFirst({
    where: { ...clubAccessWhere(scope), slug },
    select: {
      id: true, name: true, slug: true, summary: true, description: true, category: true,
      capacity: true, meetingDay: true, status: true, icon: true, createdAt: true,
      _count: { select: { members: { where: { status: 'ACTIVE', user: { isActive: true } } } } },
      posts: {
        where: { status: 'PUBLISHED', organizationId: scope.organizationId },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: { id: true, content: true, createdAt: true, author: { select: { name: true } } },
      },
    },
  })
  if (!club) notFound()

  const canManage = canAccessClub(scope, club.id, membershipManage)
  const mayReadRoster = canAccessClub(scope, club.id, subdivisionRosterView)
  const [membership, roster] = await Promise.all([
    db.growthClubMember.findUnique({
      where: { clubId_userId: { clubId: club.id, userId: scope.userId } }, select: { role: true, status: true },
    }),
    mayReadRoster ? db.growthClubMember.findMany({
      where: { clubId: club.id, status: 'ACTIVE', user: { isActive: true } }, take: 30,
      orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }], select: { id: true, role: true, joinedAt: true, user: { select: { name: true } } },
    }) : [],
  ])
  const memberCount = club._count.members

  return <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
    <Link href="/dashboard/clubs" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowRight className="size-4" aria-hidden="true" />
      بازگشت به باشگاه‌ها
    </Link>

    <section className="overflow-hidden rounded-2xl border bg-background shadow-sm">
      <div className="h-28 bg-gradient-to-l from-primary/25 via-primary/10 to-muted" />
      <div className="px-5 pb-5">
        <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-end gap-4">
            <span className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-background bg-background shadow-sm">
              {club.icon
                ? <Image src={club.icon} alt={`نشان ${club.name}`} width={96} height={96} className="size-full object-cover" />
                : <span className="text-2xl font-black text-primary">{club.name.slice(0, 2)}</span>}
            </span>
            <div className="pb-1">
              <h1 className="text-xl font-black leading-8 sm:text-2xl">{club.name}</h1>
              <p className="text-xs text-muted-foreground">{club.category} · {statusLabel[club.status] ?? club.status}</p>
            </div>
          </div>
          <p className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">ساخته‌شده در {faDate(club.createdAt)}</p>
        </div>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">{club.summary}</p>
        {scope && <div className="mt-4"><ClubActions clubId={club.id} clubStatus={club.status} membership={membership} canManage={canManage} /></div>}
      </div>
    </section>

    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl border bg-background p-4">
        <p className="flex items-center gap-2 text-xs text-muted-foreground"><Users className="size-4" aria-hidden="true" />اعضای فعال</p>
        <p className="mt-2 text-lg font-bold">{memberCount}{club.capacity ? <span className="text-sm font-normal text-muted-foreground"> از {club.capacity}</span> : null}</p>
      </div>
      <div className="rounded-xl border bg-background p-4">
        <p className="flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays className="size-4" aria-hidden="true" />زمان گردهمایی</p>
        <p className="mt-2 text-lg font-bold">{club.meetingDay || 'اعلام نشده'}</p>
      </div>
      <div className="rounded-xl border bg-background p-4">
        <p className="flex items-center gap-2 text-xs text-muted-foreground"><MapPin className="size-4" aria-hidden="true" />دسته‌بندی</p>
        <p className="mt-2 text-lg font-bold">{club.category}</p>
      </div>
    </div>

    <section className="rounded-2xl border bg-background p-5">
      <h2 className="text-base font-bold">دربارهٔ باشگاه</h2>
      <p className="mt-3 whitespace-pre-line text-sm leading-8 text-muted-foreground">{club.description || club.summary}</p>
    </section>

    {mayReadRoster && <section className="rounded-2xl border bg-background p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">اعضای باشگاه</h2>
        <span className="text-xs text-muted-foreground">{memberCount} نفر</span>
      </div>
      {roster.length
        ? <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {roster.map((member) => <li key={member.id} className="flex items-center gap-3 rounded-xl bg-muted/40 p-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">{member.user.name.slice(0, 1)}</span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{member.user.name}</span>
                <span className="block text-xs text-muted-foreground">{roleLabel[member.role] ?? member.role} · از {faDate(member.joinedAt)}</span>
              </span>
            </li>)}
          </ul>
        : <p className="mt-3 text-sm text-muted-foreground">هنوز عضوی در این باشگاه ثبت نشده است.</p>}
    </section>}

    <section className="rounded-2xl border bg-background p-5">
      <h2 className="text-base font-bold">فعالیت‌های باشگاه</h2>
      {club.posts.length
        ? <ul className="mt-4 space-y-3">
            {club.posts.map((post) => <li key={post.id} className="rounded-xl border p-4">
              <p className="text-sm leading-7">{post.content}</p>
              <p className="mt-2 text-xs text-muted-foreground">{post.author?.name || 'مدیر باشگاه'} · {faDate(post.createdAt)}</p>
            </li>)}
          </ul>
        : <p className="mt-3 text-sm text-muted-foreground">هنوز فعالیتی برای این باشگاه ثبت نشده است.</p>}
    </section>
  </div>
}
