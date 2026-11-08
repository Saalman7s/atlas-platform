// GET /api/console/station-schedule?userId=  — load a user's weekly schedule
// PUT /api/console/station-schedule          — body {userId, days:[{weekday,stations,autoMove}]}
//
// Workspace OWNER only (Decision 2 of the pack spec: "Edited only by
// workspace OWNER").  The target user must be a member of the VIEWER's
// workspace and must have `linuxUser` set — 404 when either condition
// fails (same non-disclosure posture as `lib/ai/authz.ts`).
//
// GET additionally returns `stationsOfInstance` so the editor dialog can
// validate / populate its station picker without a second round-trip.
import { NextRequest, NextResponse } from 'next/server'
import { db, WorkspaceRole } from '@/lib/db'
import { currentUser } from '@/lib/current-user'
import { stationsOfInstance, loadSchedule, saveSchedule } from '@/lib/console/station-move/schedule'

export const dynamic = 'force-dynamic'

function err(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status })
}

/** Loads a workspace member by `userId`, scoped to `workspaceId`, with
 * the `user.linuxUser` field included.  Returns `null` when the user is
 * not a member of that workspace (never 403 — existence is not disclosed). */
async function loadMemberInWorkspace(userId: string, workspaceId: string) {
  return db.membership.findFirst({
    where: { userId, workspaceId },
    select: { id: true, userId: true, user: { select: { linuxUser: true } } },
  })
}

// GET /api/console/station-schedule?userId=<id>
export async function GET(req: NextRequest) {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)
  if (!viewer.workspaceId) return err('محیط کاری مشخص نشده', 400)
  if (viewer.role !== WorkspaceRole.OWNER) {
    return err('فقط مالک محیط کاری دسترسی دارد', 403)
  }

  const userId = new URL(req.url).searchParams.get('userId')?.trim()
  if (!userId) return err('userId الزامی است', 400)

  const membership = await loadMemberInWorkspace(userId, viewer.workspaceId)
  if (!membership) return err('کاربر در این محیط کاری یافت نشد', 404)

  const linuxUser = membership.user.linuxUser
  if (!linuxUser) return err('این کاربر linuxUser ندارد', 404)

  const [schedule, stations] = await Promise.all([
    loadSchedule(userId),
    Promise.resolve(stationsOfInstance(linuxUser)),
  ])

  return NextResponse.json({ success: true, data: { schedule, stationsOfInstance: stations, linuxUser } })
}

// PUT /api/console/station-schedule — body { userId, days: [{weekday, stations, autoMove}] }
export async function PUT(req: NextRequest) {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)
  if (!viewer.workspaceId) return err('محیط کاری مشخص نشده', 400)
  if (viewer.role !== WorkspaceRole.OWNER) {
    return err('فقط مالک محیط کاری دسترسی دارد', 403)
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return err('داده نامعتبر', 422)
  }
  const b = body as Record<string, unknown>
  const userId = (b.userId as string | undefined)?.trim() ?? ''
  if (!userId) return err('userId الزامی است', 422)

  const daysRaw = b.days
  if (!Array.isArray(daysRaw) || daysRaw.length === 0) {
    return err('days الزامی است و باید آرایه‌ای غیرخالی باشد', 422)
  }

  const membership = await loadMemberInWorkspace(userId, viewer.workspaceId)
  if (!membership) return err('کاربر در این محیط کاری یافت نشد', 404)

  const linuxUser = membership.user.linuxUser
  if (!linuxUser) return err('این کاربر linuxUser ندارد', 404)

  // Validate shape of each row before touching the DB
  const days: Array<{ weekday: number; stations: string[]; autoMove: boolean }> = []
  for (const raw of daysRaw as unknown[]) {
    if (!raw || typeof raw !== 'object') return err('هر روز باید یک شیء باشد', 422)
    const r = raw as Record<string, unknown>
    const weekday = r.weekday
    const stations = r.stations
    const autoMove = r.autoMove
    if (typeof weekday !== 'number' || !Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
      return err('weekday باید عددی صحیح بین ۰ و ۶ باشد', 422)
    }
    if (!Array.isArray(stations) || stations.some((s) => typeof s !== 'string')) {
      return err('stations باید آرایه‌ای از رشته باشد', 422)
    }
    if (typeof autoMove !== 'boolean') {
      return err('autoMove باید boolean باشد', 422)
    }
    days.push({ weekday, stations, autoMove })
  }

  try {
    await saveSchedule(userId, days, viewer.id, linuxUser)
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطای ذخیره‌سازی', 400)
  }

  return NextResponse.json({ success: true })
}
