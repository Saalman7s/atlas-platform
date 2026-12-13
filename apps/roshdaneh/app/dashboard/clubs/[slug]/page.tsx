import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { ArrowRight, CalendarDays, MapPin, Users } from 'lucide-react'
import { db } from '@/bonyad/lib/db'
import { attendanceView, canAccessClub, clubAccessWhere, getClubScope, membershipManage, subdivisionManage } from '@/bonyad/lib/clubs/access'
import { ClubSubdivisionTree } from './club-subdivision-tree'

const roleLabel: Record<string, string> = { OWNER: 'مالک باشگاه', MANAGER: 'مدیر باشگاه', MEMBER: 'عضو' }
const statusLabel: Record<string, string> = { OPEN: 'باز برای عضویت', FULL: 'ظرفیت تکمیل', CLOSED: 'بسته' }
const attendanceLabel = { PRESENT: 'حاضر', ABSENT: 'غایب', LATE: 'با تأخیر', EXCUSED: 'غیبت موجه' }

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
      subdivisions: { orderBy: [{ name: 'asc' }, { id: 'asc' }], select: { id: true, name: true, kind: true, parentId: true } },
      members: {
        where: { status: 'ACTIVE', user: { isActive: true } },
        orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
        take: 30,
        select: { id: true, role: true, joinedAt: true, user: { select: { id: true, name: true } } },
      },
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

  const memberCount = club._count.members
  const canManage = canAccessClub(scope, club.id, subdivisionManage)
  const canViewAttendance = canAccessClub(scope, club.id, attendanceView)
  const since = new Date()
  since.setUTCHours(0, 0, 0, 0)
  since.setUTCDate(since.getUTCDate() - 29)
  const attendance = canViewAttendance ? await db.growthClubAttendanceRecord.groupBy({
    by: ['status'],
    where: {
      membership: { clubId: club.id },
      session: { clubId: club.id, organizationId: scope.organizationId, archivedAt: null, sessionDate: { gte: since } },
    },
    _count: { _all: true },
  }) : []

  return <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
    <Link href="/dashboard/roshdaneh/clubs/organization" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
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

    <ClubSubdivisionTree key={club.id} clubId={club.id} nodes={club.subdivisions} canManage={canManage} />

    {canViewAttendance && <section className="space-y-3 rounded-2xl border bg-background p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold">حضور و غیاب ۳۰ روز اخیر</h2>
        <Link href="/dashboard/roshdaneh/attendance" className="text-sm text-primary">مدیریت حضور و غیاب</Link>
      </div>
      {attendance.length ? <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Object.entries(attendanceLabel).map(([status, label]) => <div key={status} className="rounded-lg border p-3">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-lg font-bold">{(attendance.find((row) => row.status === status)?._count._all ?? 0).toLocaleString('fa-IR')}</dd>
        </div>)}
      </dl> : <p className="text-sm text-muted-foreground">در این بازه حضور و غیابی ثبت نشده است.</p>}
    </section>}

    <section className="rounded-2xl border bg-background p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold">اعضای باشگاه</h2>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">{club.members.length.toLocaleString('fa-IR')} از {memberCount.toLocaleString('fa-IR')} نفر</span>
          {canAccessClub(scope, club.id, membershipManage) && <Link href={`/dashboard/clubs/${encodeURIComponent(club.slug)}/roster`} className="text-sm text-primary">تخصیص اعضا به بخش‌ها</Link>}
        </div>
      </div>
      {memberCount
        ? <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {club.members.map((member) => <li key={member.id} className="flex items-center gap-3 rounded-xl bg-muted/40 p-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">{member.user.name.slice(0, 1)}</span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{member.user.name}</span>
                <span className="block text-xs text-muted-foreground">{roleLabel[member.role] ?? member.role} · از {faDate(member.joinedAt)}</span>
              </span>
            </li>)}
          </ul>
        : <p className="mt-3 text-sm text-muted-foreground">هنوز عضوی در این باشگاه ثبت نشده است.</p>}
    </section>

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
