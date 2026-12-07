import { NextRequest, NextResponse } from 'next/server'
import { Role, IssueStatus } from '@/lib/hosting/db'
import { getTenantScope } from '@/lib/hosting/tenant-scope'
import { listIssuesAcrossEvents } from '@/lib/hosting/services/issue-service'

/** نمای بین‌دوره‌ای کسری‌ها/مشکلات — برای رجوع در دوره‌ی بعد. */
export async function GET(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const statusParam = req.nextUrl.searchParams.get('status')
  const status = statusParam && statusParam in IssueStatus ? (statusParam as IssueStatus) : undefined
  const items = await listIssuesAcrossEvents(tenantId, status)
  return NextResponse.json({ success: true, data: items })
}
