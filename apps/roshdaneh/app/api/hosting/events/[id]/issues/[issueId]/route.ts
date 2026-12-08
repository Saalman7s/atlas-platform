import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { updateIssueSchema } from '@/bonyad/lib/hosting/validations/issue'
import { deleteIssue, updateIssue } from '@/bonyad/lib/hosting/services/issue-service'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; issueId: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { issueId } = await params
  const parsed = updateIssueSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  try {
    const updated = await updateIssue(tenantId, issueId, parsed.data)
    return NextResponse.json({ success: true, data: updated })
  } catch {
    return NextResponse.json({ success: false, error: 'مورد یافت نشد' }, { status: 404 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; issueId: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { issueId } = await params
  try {
    await deleteIssue(tenantId, issueId)
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ success: false, error: 'مورد یافت نشد' }, { status: 404 })
  }
}
