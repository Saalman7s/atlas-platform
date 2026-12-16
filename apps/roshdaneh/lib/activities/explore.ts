import { db, type Prisma } from '@/lib/db'
import { activityGrowth, growthPresentation } from '@/config/activity-growth'
import { publicActivityOwner, publicActivityWhere } from './access'
import { activityDay } from './service'

export async function exploreActivities(viewerId: string, filter: { search?: string; category?: string; following: boolean; offset: number }) {
  const cutoff = new Date(Date.now() - activityGrowth.windowDays * 86400000)
  const owner: Prisma.UserWhereInput = {
    ...publicActivityOwner(viewerId), id: { not: viewerId },
    ...(filter.following && { followers: { some: { followerId: viewerId } } }),
    ...(filter.search && { OR: [
      { displayName: { contains: filter.search, mode: 'insensitive' } },
      { username: { contains: filter.search, mode: 'insensitive' } },
    ] }),
  }
  const projects = await db.personalActivity.groupBy({
    by: ['userId'],
    where: { ...publicActivityWhere(viewerId), user: owner, occurredAt: { gte: cutoff },
      ...(filter.category && { form: { type: { category: { key: filter.category } } } }) },
    _max: { occurredAt: true },
    orderBy: [{ _max: { occurredAt: 'desc' } }, { userId: 'asc' }], skip: filter.offset, take: 13,
  })
  const ids = projects.slice(0, 12).map(({ userId }) => userId)
  if (!ids.length) return { people: [], next: null }
  const people = await db.user.findMany({
    where: { ...owner, id: { in: ids } },
    select: {
      id: true, username: true, displayName: true, avatarUrl: true, role: true,
      clubMemberships: { where: { status: 'approved' }, select: { club: { select: { id: true, name: true } } } },
      growthAwards: { select: { kind: true, title: true }, orderBy: { issuedAt: 'desc' }, take: 6 },
      personalActivities: {
        where: { ...publicActivityWhere(viewerId), occurredAt: { gte: cutoff } },
        orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }], take: 250,
        select: { occurredAt: true, form: { select: { type: { select: { category: { select: { key: true, label: true } } } } } } },
      },
    },
  })
  const peopleById = new Map(people.map((person) => [person.id, person]))
  return {
    next: projects.length > 12 ? filter.offset + 12 : null,
    people: ids.flatMap((id) => {
      const person = peopleById.get(id)
      if (!person?.personalActivities.length) return []
      const { personalActivities, clubMemberships, growthAwards, ...profile } = person
      const clubs = clubMemberships.map(({ club }) => club)
      const awards = growthAwards
      const categories = new Map<string, { key: string; label: string }>()
      const days = new Set<string>()
      for (const activity of personalActivities) {
        const { category } = activity.form.type
        categories.set(category.key, category)
        days.add(activityDay(activity.occurredAt))
      }
      return [{ ...profile, days: days.size, categories: [...categories.values()],
        clubs, awards,
        style: growthPresentation(days.size, categories.size) }]
    }),
  }
}
