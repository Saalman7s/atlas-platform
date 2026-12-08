import { NextRequest, NextResponse } from 'next/server'
import { LinkKind, LinkEventType } from '@/bonyad/lib/hosting/db'
import { resolveShortLink, recordLinkEvent } from '@/bonyad/lib/hosting/services/link-service'

/** لینک کوتاه پیامکی: ثبت کلیک + redirect به فرم نظرسنجی/ثبت‌نام با ref=code (§۵.۴ سند). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const link = await resolveShortLink(code)
  if (!link) {
    return NextResponse.redirect(new URL('/', req.url))
  }

  await recordLinkEvent(link.tenantId, link.eventId, link.kind, LinkEventType.CLICK, link.id)

  const path = link.kind === LinkKind.SURVEY ? 'survey' : 'register'
  return NextResponse.redirect(new URL(`/hosting/${path}/${link.event.tenant.slug}?ref=${code}`, req.url))
}
