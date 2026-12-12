import { db, LinkKind, LinkEventType, Prisma } from '@/bonyad/lib/hosting/db'
import { generateShortCode } from '@/bonyad/lib/hosting/short-code'

async function createUniqueShortLink(
  tenantId: string,
  eventId: string,
  kind: LinkKind,
  campaignId?: string,
  personId?: string
) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await db.shortLink.create({
        data: { tenantId, eventId, kind, campaignId, personId, code: generateShortCode() },
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' && attempt < 4) continue
      throw error
    }
  }
  throw new Error('ساخت لینک کوتاه ناموفق بود')
}

export { createUniqueShortLink as createShortLink }

export async function recordLinkEvent(
  tenantId: string,
  eventId: string,
  kind: LinkKind,
  type: LinkEventType,
  linkId?: string | null,
  meta?: string
) {
  return db.linkEvent.create({ data: { tenantId, eventId, kind, type, linkId: linkId ?? null, meta } })
}

export async function resolveShortLink(code: string) {
  return db.shortLink.findUnique({
    where: { code },
    include: { event: { include: { tenant: { select: { slug: true } } } } },
  })
}

/** آمار قیف per-کمپین: ارسال‌شده، کلیک (distinct link)، شروع، تکمیل، خطا، رهاکرده. */
export async function getCampaignFunnel(tenantId: string, campaignId: string) {
  const campaign = await db.smsCampaign.findFirst({ where: { id: campaignId, tenantId }, include: { links: true } })
  if (!campaign) throw new Error('NOT_FOUND: کمپین یافت نشد')

  const linkIds = campaign.links.map((l) => l.id)
  const linkEvents =
    linkIds.length > 0 ? await db.linkEvent.findMany({ where: { tenantId, linkId: { in: linkIds } } }) : []

  const clickedLinkIds = new Set(linkEvents.filter((e) => e.type === LinkEventType.CLICK).map((e) => e.linkId))
  const completedLinkIds = new Set(linkEvents.filter((e) => e.type === LinkEventType.COMPLETE).map((e) => e.linkId))

  return {
    sent: campaign.sentCount,
    failed: campaign.failedCount,
    total: campaign.totalCount,
    clicked: clickedLinkIds.size,
    started: new Set(linkEvents.filter((e) => e.type === LinkEventType.START).map((e) => e.linkId)).size,
    completed: completedLinkIds.size,
    error: linkEvents.filter((e) => e.type === LinkEventType.FAIL).length,
    abandoned: [...clickedLinkIds].filter((id) => !completedLinkIds.has(id)).length,
    timeline: linkEvents
      .filter((e) => e.type === LinkEventType.CLICK)
      .sort((a, b) => a.at.getTime() - b.at.getTime())
      .map((e) => ({ at: e.at })),
  }
}

export async function listCampaigns(tenantId: string, eventId: string) {
  return db.smsCampaign.findMany({ where: { tenantId, eventId }, orderBy: { createdAt: 'desc' } })
}
