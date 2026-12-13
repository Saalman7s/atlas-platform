import { NextRequest, NextResponse } from 'next/server'
import { getLegacyMizbanAccess } from '@/lib/mizban-current-user'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const access = await getLegacyMizbanAccess()
  if ('error' in access) return NextResponse.json({ error: access.error }, { status: access.status })

  try {
    const { tenant } = access
    if (!tenant) return NextResponse.json({ topics: [], responses: [] })

    const event = await mizbanDb.event.findFirst({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
    })

    const topics = await mizbanDb.surveyTopic.findMany({
      where: { tenantId: tenant.id },
      orderBy: { order: 'asc' },
    })

    const responses = event
      ? await mizbanDb.surveyResponse.findMany({
          where: { tenantId: tenant.id, eventId: event.id },
          include: { person: true },
          orderBy: { submittedAt: 'desc' },
        })
      : []

    return NextResponse.json({
      topics: topics.map((t) => ({ id: t.id, title: t.title, parentId: t.parentId, active: t.active })),
      responses: responses.map((r) => ({
        id: r.id,
        personName: `${r.person.firstName} ${r.person.lastName}`,
        overallScore: r.overallScore,
        npsScore: r.npsScore,
        wouldReturn: r.wouldReturn,
        comment: r.comment,
        submittedAt: r.submittedAt.toISOString(),
      })),
      tenantId: tenant.id,
      eventId: event?.id,
    })
  } catch (e) {
    console.error('Survey fetch error:', e)
    return NextResponse.json({ topics: [], responses: [], error: 'unavailable' }, { status: 503 })
  }
}
