// app/api/pm/provision/route.ts — POST: provision ERPNext users for memberships.
// Guard: فقط OWNER یا ADMIN ی workspace.
// Body: { membershipId: string } | { all: true }
// Response: { provisioned, already_active, skipped_viewer, no_erp_site, errors }
// هیچ secret در پاسخ.
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { db, WorkspaceRole } from '@/lib/db'
import { provisionMembership } from '@/lib/pm/provision-user'

export const dynamic = 'force-dynamic'

const ADMIN_ROLES: WorkspaceRole[] = [WorkspaceRole.OWNER, WorkspaceRole.ADMIN]

function err(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status })
}

export async function POST(req: NextRequest) {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)
  if (!viewer.workspaceId) return err('محیط کاری مشخص نشده', 400)
  if (!viewer.role || !ADMIN_ROLES.includes(viewer.role)) {
    return err('فقط مالک یا ادمین محیط کاری می‌توانند کاربران ERPNext را تأمین کنند', 403)
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return err('داده نامعتبر', 422)
  }

  const b = body as Record<string, unknown>

  let membershipIds: string[]

  if (b.all === true) {
    // همه‌ی Membership های فعال workspace (به‌جز VIEWER)
    const memberships = await db.membership.findMany({
      where: {
        workspaceId: viewer.workspaceId,
        isActive: true,
        role: { not: WorkspaceRole.VIEWER },
      },
      select: { id: true },
    })
    membershipIds = memberships.map((m) => m.id)
  } else if (typeof b.membershipId === 'string' && b.membershipId) {
    // بررسی تعلق membership به workspace ی viewer
    const membership = await db.membership.findFirst({
      where: { id: b.membershipId, workspaceId: viewer.workspaceId },
      select: { id: true },
    })
    if (!membership) return err('عضو یافت نشد', 404)
    membershipIds = [b.membershipId]
  } else {
    return err('باید membershipId یا all:true ارسال شود', 422)
  }

  const counts = {
    provisioned: 0,
    already_active: 0,
    skipped_viewer: 0,
    no_erp_site: 0,
    errors: 0,
  }
  const errorDetails: string[] = []

  for (const membershipId of membershipIds) {
    try {
      const result = await provisionMembership(membershipId)
      counts[result]++
    } catch (err) {
      counts.errors++
      // پیام خطا بدون secret
      errorDetails.push(
        `${membershipId}: ${err instanceof Error ? err.message : 'خطای ناشناخته'}`,
      )
      console.error(`[api/pm/provision] خطا در تأمین ${membershipId}:`, err)
    }
  }

  return NextResponse.json({
    success: counts.errors === 0,
    data: {
      total: membershipIds.length,
      ...counts,
      ...(errorDetails.length > 0 ? { errorDetails } : {}),
    },
  })
}
