import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { authorizeRosterImport } from '@/lib/personnel/roster-import/request'
import { buildReportCsv, type ReportCsvLabels } from '@/lib/personnel/roster-import/report'
import type { RosterReportEntry } from '@/lib/personnel/roster-import/types'
import fa from '@/i18n/messages/fa.json'
import en from '@/i18n/messages/en.json'

function labelsFor(lang: string | null): ReportCsvLabels {
  const report = (lang === 'en' ? en : fa).rosterImport.report
  return {
    headers: report.headers,
    kind: (kind) => report.kinds[kind] ?? kind,
    severity: (severity) => report.severity[severity] ?? severity,
  }
}

/** GET /api/personnel/roster-import/[id]/report?lang=fa|en — گزارش ردیف‌های یک ورود به CSV */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await authorizeRosterImport()
  if (actor instanceof NextResponse) return actor
  const { id } = await params

  const item = await db.rosterImport.findFirst({ where: { id, organizationId: actor.organizationId } })
  if (!item) return jsonError('ورود لیست یافت نشد', 404)

  const entries = ((item.report as { entries?: RosterReportEntry[] } | null)?.entries ?? []) as RosterReportEntry[]
  const csv = buildReportCsv(entries, labelsFor(req.nextUrl.searchParams.get('lang')))
  const fileName = `roster-report-${item.listType}-${item.listDate.replace(/\//g, '')}-${item.id.slice(0, 8)}.csv`

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Cache-Control': 'no-store',
    },
  })
}
