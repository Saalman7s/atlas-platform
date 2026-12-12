import { db, EventStatus, PersonStatus, PersonType, Prisma } from '@/bonyad/lib/hosting/db'
import { DEFAULT_SURVEY_TOPICS, type SurveyTopicSeed } from '@/bonyad/lib/hosting/constants/survey'
import type { CreateSurveyTopicValues, UpdateSurveyTopicValues } from '@/bonyad/lib/hosting/validations/survey'
import { resolveShortLink } from '@/bonyad/lib/hosting/services/link-service'

/**
 * تعیین دوره برای فرم عمومی نظرسنجی: با eventSlug → همان دوره‌ی مشخص (لینک قابل‌اشتراک‌گذاری
 * گزارش دوره)؛ با `?ref=<code>` → دوره‌ی همان ShortLink؛ بدون هیچ‌کدام → دوره‌ی ACTIVE، وگرنه
 * آخرین CLOSED (§۴.۲ سند). لینک هم برگردانده می‌شود تا LinkEvent با linkId ثبت شود.
 */
export async function resolveEventForSurvey(tenantId: string, refCode?: string, eventSlug?: string) {
  if (eventSlug) {
    const event = await db.event.findFirst({ where: { tenantId, slug: eventSlug } })
    if (event) return { event, link: null }
  }

  if (refCode) {
    const link = await resolveShortLink(refCode)
    if (link && link.tenantId === tenantId) {
      const event = await db.event.findFirst({ where: { id: link.eventId, tenantId } })
      if (event) return { event, link }
    }
  }

  const active = await db.event.findFirst({ where: { tenantId, status: EventStatus.ACTIVE } })
  if (active) return { event: active, link: null }

  const lastClosed = await db.event.findFirst({
    where: { tenantId, status: EventStatus.CLOSED },
    orderBy: { closedAt: 'desc' },
  })
  return { event: lastClosed, link: null }
}

/** Seed درخت پیش‌فرض موضوعات — idempotent per-tenant؛ فقط وقتی tenant هنوز هیچ موضوعی ندارد. */
export async function ensureDefaultSurveyTopics(tenantId: string) {
  const existing = await db.surveyTopic.count({ where: { tenantId } })
  if (existing > 0) return

  async function createNode(node: SurveyTopicSeed, parentId: string | null, order: number) {
    const created = await db.surveyTopic.create({
      data: { tenantId, parentId, title: node.title, order },
    })
    if (node.children) {
      for (let i = 0; i < node.children.length; i++) {
        await createNode(node.children[i], created.id, i)
      }
    }
  }

  for (let i = 0; i < DEFAULT_SURVEY_TOPICS.length; i++) {
    await createNode(DEFAULT_SURVEY_TOPICS[i], null, i)
  }
}

export type SurveyTopicNode = {
  id: string
  title: string
  order: number
  active: boolean
  parentId: string | null
  children: SurveyTopicNode[]
}

export async function listSurveyTopicsTree(tenantId: string, includeInactive = true): Promise<SurveyTopicNode[]> {
  const flat = await db.surveyTopic.findMany({
    where: { tenantId, ...(includeInactive ? {} : { active: true }) },
    orderBy: { order: 'asc' },
  })

  const byId = new Map<string, SurveyTopicNode>(
    flat.map((t) => [t.id, { id: t.id, title: t.title, order: t.order, active: t.active, parentId: t.parentId, children: [] }])
  )
  const roots: SurveyTopicNode[] = []
  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node)
    } else {
      roots.push(node)
    }
  }
  return roots
}

/** فقط موضوعات برگِ فعال (بدون فرزند فعال) — این‌ها امتیاز می‌گیرند. */
export async function listActiveLeafTopics(tenantId: string) {
  const topics = await db.surveyTopic.findMany({ where: { tenantId, active: true }, orderBy: { order: 'asc' } })
  const parentIds = new Set(topics.map((t) => t.parentId).filter((id): id is string => !!id))
  return topics.filter((t) => !parentIds.has(t.id))
}

export async function createSurveyTopic(tenantId: string, data: CreateSurveyTopicValues) {
  if (data.parentId) {
    const parent = await db.surveyTopic.findFirst({ where: { id: data.parentId, tenantId } })
    if (!parent) throw new Error('NOT_FOUND: موضوع والد یافت نشد')
  }
  return db.surveyTopic.create({
    data: { tenantId, parentId: data.parentId ?? null, title: data.title, order: data.order },
  })
}

export async function updateSurveyTopic(tenantId: string, id: string, data: UpdateSurveyTopicValues) {
  const topic = await db.surveyTopic.findFirst({ where: { id, tenantId } })
  if (!topic) throw new Error('NOT_FOUND: موضوع یافت نشد')
  return db.surveyTopic.update({ where: { id }, data })
}

/** حذف واقعی فقط اگر بدون فرزند و بدون پاسخ باشد؛ وگرنه غیرفعال می‌شود. */
export async function deleteSurveyTopic(tenantId: string, id: string) {
  const topic = await db.surveyTopic.findFirst({ where: { id, tenantId } })
  if (!topic) throw new Error('NOT_FOUND: موضوع یافت نشد')

  const [childrenCount, answersCount] = await Promise.all([
    db.surveyTopic.count({ where: { parentId: id } }),
    db.surveyAnswer.count({ where: { topicId: id } }),
  ])
  if (childrenCount > 0) throw new Error('ابتدا زیرموضوعات را حذف یا غیرفعال کنید')

  if (answersCount > 0) {
    return db.surveyTopic.update({ where: { id }, data: { active: false } })
  }
  await db.surveyTopic.delete({ where: { id } })
  return null
}

/** BR-18: نظرسنجی فقط برای افراد همان دوره با status حاضرشده. */
export async function findEligiblePersonForSurvey(tenantId: string, eventId: string, nationalCode: string) {
  return db.person.findFirst({
    where: { tenantId, eventId, personType: PersonType.GUEST, nationalCode, status: { in: [PersonStatus.ADMITTED, PersonStatus.EXITED] } },
    include: { group: { select: { code: true } } },
  })
}

export async function findExistingSurveyResponse(tenantId: string, eventId: string, personId: string) {
  return db.surveyResponse.findFirst({ where: { tenantId, eventId, personId } })
}

export async function submitSurveyResponse(
  tenantId: string,
  eventId: string,
  personId: string,
  data: {
    overallScore: number
    npsScore: number
    wouldReturn: boolean
    howHeard?: string
    comment?: string
    refCode?: string
    answers: { topicId: string; score: number }[]
  }
) {
  try {
    return await db.$transaction(async (tx) => {
      const response = await tx.surveyResponse.create({
        data: {
          tenantId,
          eventId,
          personId,
          overallScore: data.overallScore,
          npsScore: data.npsScore,
          wouldReturn: data.wouldReturn,
          howHeard: data.howHeard || null,
          comment: data.comment || null,
          refCode: data.refCode || null,
        },
      })
      if (data.answers.length > 0) {
        await tx.surveyAnswer.createMany({
          data: data.answers.map((a) => ({ responseId: response.id, topicId: a.topicId, score: a.score })),
        })
      }
      return response
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new Error('DUPLICATE: قبلاً برای این دوره نظرسنجی ثبت کرده‌اید')
    }
    throw error
  }
}

/** برای پنل نتایج: مشارکت، میانگین کلی/NPS، میانگین per-موضوع، کامنت‌ها. */
export async function getSurveyResults(tenantId: string, eventId: string) {
  const [eligibleCount, responses, topics] = await Promise.all([
    db.person.count({ where: { tenantId, eventId, personType: PersonType.GUEST, status: { in: [PersonStatus.ADMITTED, PersonStatus.EXITED] } } }),
    db.surveyResponse.findMany({
      where: { tenantId, eventId },
      include: {
        person: { select: { firstName: true, lastName: true, group: { select: { code: true } } } },
        answers: true,
      },
      orderBy: { submittedAt: 'desc' },
    }),
    db.surveyTopic.findMany({ where: { tenantId }, orderBy: { order: 'asc' } }),
  ])

  const topicTitleById = new Map(topics.map((t) => [t.id, t.title]))
  const topicStats = new Map<string, { sum: number; count: number }>()
  for (const r of responses) {
    for (const a of r.answers) {
      const bucket = topicStats.get(a.topicId) ?? { sum: 0, count: 0 }
      bucket.sum += a.score
      bucket.count += 1
      topicStats.set(a.topicId, bucket)
    }
  }
  const topicAverages = [...topicStats.entries()]
    .map(([topicId, v]) => ({ topicId, title: topicTitleById.get(topicId) ?? topicId, average: Number((v.sum / v.count).toFixed(2)), count: v.count }))
    .sort((a, b) => b.average - a.average)

  const overallScores = responses.map((r) => r.overallScore).filter((s): s is number => s !== null)
  const npsScores = responses.map((r) => r.npsScore).filter((s): s is number => s !== null)

  return {
    eligibleCount,
    responseCount: responses.length,
    participationRate: eligibleCount > 0 ? Number(((responses.length / eligibleCount) * 100).toFixed(1)) : 0,
    avgOverallScore: overallScores.length > 0 ? Number((overallScores.reduce((s, v) => s + v, 0) / overallScores.length).toFixed(2)) : 0,
    avgNpsScore: npsScores.length > 0 ? Number((npsScores.reduce((s, v) => s + v, 0) / npsScores.length).toFixed(2)) : 0,
    topicAverages,
    comments: responses
      .filter((r) => r.comment)
      .map((r) => ({
        id: r.id,
        comment: r.comment!,
        personName: `${r.person.firstName} ${r.person.lastName}`,
        groupCode: r.person.group!.code,
        submittedAt: r.submittedAt,
      })),
  }
}
