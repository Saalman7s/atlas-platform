import { NextRequest, NextResponse } from 'next/server'
import { jsonError } from '@/lib/api-helpers'
import { authorizeRosterImport, clientIp, parseRosterImportRequest, summarizePlan } from '@/lib/personnel/roster-import/request'
import { commitRosterImport, RosterCommitError } from '@/lib/personnel/roster-import/server'

/**
 * POST /api/personnel/roster-import/commit — ورود لیست کارکنان/غیبت: یک تراکنش برای هر برگه
 * (غیبت آخر) + ردیف `RosterImport` + `ActivityLog` (§۷.۱ مرحلهٔ ۴). multipart: `file` + `config`.
 */
export async function POST(req: NextRequest) {
  const actor = await authorizeRosterImport()
  if (actor instanceof NextResponse) return actor

  const request = await parseRosterImportRequest(req)
  if (request instanceof NextResponse) return request

  try {
    const committed = await commitRosterImport({
      organizationId: actor.organizationId,
      userId: actor.id,
      userEmail: actor.email,
      ipAddress: clientIp(req),
      ...request,
    })
    return NextResponse.json({
      success: true,
      data: { sheets: committed.map((c) => ({ importId: c.importId, ...summarizePlan(c.plan) })) },
    })
  } catch (error) {
    if (error instanceof RosterCommitError) {
      console.error('Roster import commit failed:', error.sheetName, error.cause)
      return NextResponse.json(
        {
          success: false,
          error: `ورود برگهٔ «${error.sheetName.trim()}» ناموفق بود و هیچ تغییری از آن ثبت نشد`,
          failedSheet: error.sheetName,
          committedSheets: error.committed.map((c) => ({ importId: c.importId, ...summarizePlan(c.plan) })),
        },
        { status: 500 },
      )
    }
    console.error('Roster import commit failed:', error)
    return jsonError('خطای سرور', 500)
  }
}
