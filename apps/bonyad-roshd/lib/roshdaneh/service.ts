import { db } from '@/lib/db'

/**
 * رشدانه+ — لایهٔ دامنهٔ مسیرهای رشد، باشگاه‌ها و جامعهٔ اعضا.
 * همهٔ کوئری‌ها tenant-scoped هستند (tenant = organizationId) و userId فقط از session می‌آید.
 */

export type GrowthTrackLevel = 'FOUNDATION' | 'INTERMEDIATE' | 'ADVANCED'
export type GrowthStepState = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'

export interface GrowthStepView {
  id: string
  title: string
  description: string | null
  points: number
  order: number
  status: GrowthStepState
}

export interface GrowthTrackView {
  id: string
  slug: string
  title: string
  summary: string
  level: GrowthTrackLevel
  icon: string | null
  stepCount: number
  learnerCount: number
  enrolled: boolean
  enrollmentStatus: 'ACTIVE' | 'PAUSED' | 'COMPLETED' | null
  completedSteps: number
  percent: number
  steps: GrowthStepView[]
}

export interface GrowthClubView {
  id: string
  slug: string
  name: string
  summary: string
  description: string | null
  category: string
  capacity: number | null
  meetingDay: string | null
  status: 'OPEN' | 'FULL' | 'CLOSED'
  icon: string | null
  memberCount: number
  joined: boolean
  isFull: boolean
}

function percentOf(completed: number, total: number) {
  if (!total) return 0
  return Math.round((completed / total) * 100)
}

function mapTrack(
  track: {
    id: string
    slug: string
    title: string
    summary: string
    level: GrowthTrackLevel
    icon: string | null
    steps: { id: string; title: string; description: string | null; points: number; order: number }[]
    _count: { enrollments: number }
  },
  enrollment:
    | {
        status: 'ACTIVE' | 'PAUSED' | 'COMPLETED'
        stepProgress: { stepId: string; status: GrowthStepState }[]
      }
    | null,
): GrowthTrackView {
  const completedSteps = enrollment
    ? enrollment.stepProgress.filter((progress) => progress.status === 'COMPLETED').length
    : 0
  return {
    id: track.id,
    slug: track.slug,
    title: track.title,
    summary: track.summary,
    level: track.level,
    icon: track.icon,
    stepCount: track.steps.length,
    learnerCount: track._count.enrollments,
    enrolled: Boolean(enrollment),
    enrollmentStatus: enrollment?.status ?? null,
    completedSteps,
    percent: percentOf(completedSteps, track.steps.length),
    steps: track.steps.map((step) => ({
      id: step.id,
      title: step.title,
      description: step.description,
      points: step.points,
      order: step.order,
      status: enrollment?.stepProgress.find((progress) => progress.stepId === step.id)?.status ?? 'PENDING',
    })),
  }
}

export async function listTracks(organizationId: string, userId: string): Promise<GrowthTrackView[]> {
  const tracks = await db.growthTrack.findMany({
    where: { organizationId, status: 'PUBLISHED' },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    include: {
      steps: { orderBy: { order: 'asc' } },
      enrollments: { where: { userId }, include: { stepProgress: true } },
      _count: { select: { enrollments: true } },
    },
  })
  return tracks.map((track) => mapTrack(track, track.enrollments[0] ?? null))
}

export async function getTrack(organizationId: string, userId: string, slug: string): Promise<GrowthTrackView | null> {
  const track = await db.growthTrack.findFirst({
    where: { organizationId, slug, status: 'PUBLISHED' },
    include: {
      steps: { orderBy: { order: 'asc' } },
      enrollments: { where: { userId }, include: { stepProgress: true } },
      _count: { select: { enrollments: true } },
    },
  })
  if (!track) return null
  return mapTrack(track, track.enrollments[0] ?? null)
}

export async function enrollTrack(organizationId: string, userId: string, trackId: string) {
  const track = await db.growthTrack.findFirst({
    where: { id: trackId, organizationId, status: 'PUBLISHED' },
    include: { steps: { select: { id: true } } },
  })
  if (!track) throw new Error('مسیر رشد پیدا نشد')

  const existing = await db.growthEnrollment.findUnique({
    where: { trackId_userId: { trackId, userId } },
  })
  if (existing) return existing

  return db.$transaction(async (tx) => {
    const enrollment = await tx.growthEnrollment.create({
      data: { organizationId, trackId, userId },
    })
    if (track.steps.length > 0) {
      await tx.growthStepProgress.createMany({
        data: track.steps.map((step) => ({ enrollmentId: enrollment.id, stepId: step.id })),
      })
    }
    return enrollment
  })
}

export async function setStepCompleted(organizationId: string, userId: string, stepId: string, completed: boolean) {
  const step = await db.growthStep.findUnique({
    where: { id: stepId },
    include: { track: { include: { steps: { select: { id: true } } } } },
  })
  if (!step || step.track.organizationId !== organizationId) throw new Error('گام رشد پیدا نشد')

  const enrollment = await db.growthEnrollment.findUnique({
    where: { trackId_userId: { trackId: step.trackId, userId } },
  })
  if (!enrollment) throw new Error('ابتدا در این مسیر ثبت‌نام کنید')

  const completedAt = completed ? new Date() : null
  await db.growthStepProgress.upsert({
    where: { enrollmentId_stepId: { enrollmentId: enrollment.id, stepId } },
    update: { status: completed ? 'COMPLETED' : 'PENDING', completedAt },
    create: { enrollmentId: enrollment.id, stepId, status: completed ? 'COMPLETED' : 'PENDING', completedAt },
  })

  const doneProgress = await db.growthStepProgress.findMany({
    where: { enrollmentId: enrollment.id, status: 'COMPLETED' },
    include: { step: { select: { points: true } } },
  })
  const points = doneProgress.reduce((sum, progress) => sum + progress.step.points, 0)
  const allDone = step.track.steps.length > 0 && doneProgress.length === step.track.steps.length

  await db.growthEnrollment.update({
    where: { id: enrollment.id },
    data: {
      points,
      status: allDone ? 'COMPLETED' : 'ACTIVE',
      completedAt: allDone ? new Date() : null,
    },
  })

  return {
    points,
    completedSteps: doneProgress.length,
    totalSteps: step.track.steps.length,
    status: allDone ? ('COMPLETED' as const) : ('ACTIVE' as const),
  }
}

export async function listClubs(organizationId: string, userId: string): Promise<GrowthClubView[]> {
  const clubs = await db.growthClub.findMany({
    where: { organizationId },
    orderBy: [{ status: 'asc' }, { name: 'asc' }],
    include: { members: { where: { status: 'ACTIVE' }, select: { userId: true } } },
  })
  return clubs.map((club) => ({
    id: club.id,
    slug: club.slug,
    name: club.name,
    summary: club.summary,
    description: club.description,
    category: club.category,
    capacity: club.capacity,
    meetingDay: club.meetingDay,
    status: club.status,
    icon: club.icon,
    memberCount: club.members.length,
    joined: club.members.some((member) => member.userId === userId),
    isFull: club.capacity != null && club.members.length >= club.capacity,
  }))
}

export async function joinClub(organizationId: string, userId: string, clubId: string) {
  const club = await db.growthClub.findFirst({
    where: { id: clubId, organizationId },
    include: { members: { where: { status: 'ACTIVE' }, select: { userId: true } } },
  })
  if (!club) throw new Error('باشگاه پیدا نشد')
  if (club.status !== 'OPEN' || (club.capacity != null && club.members.length >= club.capacity)) {
    throw new Error('ظرفیت این باشگاه تکمیل است')
  }
  await db.growthClubMember.upsert({
    where: { clubId_userId: { clubId, userId } },
    update: { status: 'ACTIVE' },
    create: { clubId, userId, status: 'ACTIVE' },
  })
  return { joined: true }
}

export async function leaveClub(organizationId: string, userId: string, clubId: string) {
  const club = await db.growthClub.findFirst({ where: { id: clubId, organizationId }, select: { id: true } })
  if (!club) throw new Error('باشگاه پیدا نشد')
  await db.growthClubMember.deleteMany({ where: { clubId, userId } })
  return { joined: false }
}

export interface GrowthOverview {
  points: number
  activeTracks: number
  completedTracks: number
  availableTracks: number
  completedSteps: number
  joinedClubs: number
  availableClubs: number
  members: number
  continueTrack: { title: string; slug: string; percent: number; nextStep: string | null } | null
  ecosystem: {
    activeEventName: string | null
    guests: number
    khadems: number
    recentEvents: number
    surveyEnabled: boolean
  }
}

export async function getGrowthOverview(organizationId: string, userId: string): Promise<GrowthOverview> {
  const [tracks, clubs, enrollmentAgg, enrollmentRows, tenant] = await Promise.all([
    listTracks(organizationId, userId),
    listClubs(organizationId, userId),
    db.growthEnrollment.aggregate({
      where: { organizationId, userId },
      _sum: { points: true },
    }),
    db.growthEnrollment.findMany({
      where: { organizationId, userId, status: 'ACTIVE' },
      orderBy: { updatedAt: 'desc' },
      select: { trackId: true },
      take: 5,
    }),
    db.tenant.findUnique({
      where: { id: organizationId },
      select: { settings: { select: { enableSurvey: true } } },
    }),
  ])

  const [activeEvent, guests, khadems, recentEvents] = await Promise.all([
    db.event.findFirst({
      where: { tenantId: organizationId, status: 'ACTIVE' },
      select: { name: true },
    }),
    db.person.count({ where: { tenantId: organizationId, personType: 'GUEST' } }),
    db.person.count({ where: { tenantId: organizationId, personType: 'KHADEM' } }),
    db.event.count({ where: { tenantId: organizationId, status: 'CLOSED' } }),
  ])

  const orderedActive = enrollmentRows
    .map((row) => tracks.find((track) => track.id === row.trackId))
    .filter((track): track is GrowthTrackView => Boolean(track))

  const inProgress = orderedActive.find((track) => track.percent < 100)
  const nextStep = inProgress?.steps.find((step) => step.status !== 'COMPLETED') ?? null

  return {
    points: enrollmentAgg._sum.points ?? 0,
    activeTracks: tracks.filter((track) => track.enrolled && track.enrollmentStatus !== 'COMPLETED').length,
    completedTracks: tracks.filter((track) => track.enrollmentStatus === 'COMPLETED').length,
    availableTracks: tracks.length,
    completedSteps: tracks.reduce((sum, track) => sum + track.completedSteps, 0),
    joinedClubs: clubs.filter((club) => club.joined).length,
    availableClubs: clubs.length,
    members: await db.organizationMembership.count({ where: { organizationId, active: true } }),
    continueTrack: inProgress
      ? { title: inProgress.title, slug: inProgress.slug, percent: inProgress.percent, nextStep: nextStep?.title ?? null }
      : null,
    ecosystem: {
      activeEventName: activeEvent?.name ?? null,
      guests,
      khadems,
      recentEvents,
      surveyEnabled: tenant?.settings?.enableSurvey ?? false,
    },
  }
}

export interface CommunityMemberRow {
  userId: string
  name: string
  phone: string | null
  role: string
  active: boolean
  points: number
  clubs: number
  lastLoginAt: string | null
}

export async function listCommunity(organizationId: string): Promise<CommunityMemberRow[]> {
  const [memberships, pointsByUser, clubsByUser] = await Promise.all([
    db.organizationMembership.findMany({
      where: { organizationId },
      orderBy: [{ active: 'desc' }, { createdAt: 'asc' }],
      include: { user: { select: { id: true, name: true, phone: true, lastLoginAt: true } } },
    }),
    db.growthEnrollment.groupBy({
      by: ['userId'],
      where: { organizationId },
      _sum: { points: true },
    }),
    db.growthClubMember.groupBy({
      by: ['userId'],
      where: { status: 'ACTIVE', club: { organizationId } },
      _count: { _all: true },
    }),
  ])

  return memberships.map((membership) => ({
    userId: membership.userId,
    name: membership.user.name,
    phone: membership.user.phone,
    role: membership.role,
    active: membership.active,
    points: pointsByUser.find((row) => row.userId === membership.userId)?._sum.points ?? 0,
    clubs: clubsByUser.find((row) => row.userId === membership.userId)?._count._all ?? 0,
    lastLoginAt: membership.user.lastLoginAt ? membership.user.lastLoginAt.toISOString() : null,
  }))
}
