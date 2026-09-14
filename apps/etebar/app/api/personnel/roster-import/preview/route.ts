import { NextRequest, NextResponse } from 'next/server'
import { authorizeRosterImport, parseRosterImportRequest, summarizePlan } from '@/lib/personnel/roster-import/request'
import { previewRosterImport } from '@/lib/personnel/roster-import/server'

/**
 * POST /api/personnel/roster-import/preview — پیش‌نمایش ورود لیست کارکنان/غیبت **بدون نوشتن**
 * (سند IDENTITY_VERIFICATION.md §۷.۱ مرحلهٔ ۳). multipart: `file` + `config`.
 */
export async function POST(req: NextRequest) {
  const actor = await authorizeRosterImport()
  if (actor instanceof NextResponse) return actor

  const request = await parseRosterImportRequest(req)
  if (request instanceof NextResponse) return request

  const plans = await previewRosterImport(actor.organizationId, request.configs, request.sheets)
  return NextResponse.json({ success: true, data: { fileName: request.fileName, sheets: plans.map(summarizePlan) } })
}
