// GET /api/console/move-targets?instance=&station=&short=
//
// Returns the today-ordered list of valid move targets for a session on
// `station` of `instance`, minus the session's current station, annotated
// with which are quota-limited.
//
// Gate: console gate + `assertInstanceInScope` (same as every other
// /api/console/** read route).
//
// OWNER scope (`scope.kind === 'all'`) additionally receives `allStations`
// — every station of that instance — so the manual-move dialog can let an
// OWNER pick any station, not just the ones on today's schedule.
//
// Logic:
//  1. Resolve the User whose `linuxUser === instance`.
//  2. Load that user's schedule for today (Asia/Tehran weekday).
//  3. Fetch live sessions for the instance to find quota-limited stations.
//  4. Build the target list and pick the auto-move winner.
import { NextRequest, NextResponse } from 'next/server'
import { getConsoleGate, consoleNotFound, assertInstanceInScope } from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { getSessionsFor } from '@/lib/console/client'
import { db } from '@/lib/db'
import { stationsOfInstance, loadSchedule } from '@/lib/console/station-move/schedule'
import { tehranWeekday } from '@/lib/console/station-move/weekday'
import { limitedStations, buildTargetList, pickTarget, todayRow } from '@/lib/console/station-move/targets'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const gate = await getConsoleGate(req)
  if (!gate.ok) return consoleNotFound()

  const url = new URL(req.url)
  const instanceKey = url.searchParams.get('instance')?.trim() ?? ''
  const station = url.searchParams.get('station')?.trim() ?? ''
  // `short` is passed through for future use / audit; validated format only.
  const short = url.searchParams.get('short')?.trim() ?? ''

  if (!instanceKey || !station) {
    return NextResponse.json({ success: false, error: 'instance و station الزامی‌اند' }, { status: 400 })
  }

  if (!assertInstanceInScope(gate, instanceKey)) {
    return consoleNotFound()
  }

  const instance = getConsoleInstance(instanceKey)
  if (!instance || !instance.token) {
    return NextResponse.json({ success: false, configured: false, error: 'کنسول تنظیم نشده است' })
  }

  // 1. Resolve the User whose linuxUser matches this instance key.
  const targetUser = await db.user.findFirst({
    where: { linuxUser: instanceKey },
    select: { id: true, linuxUser: true },
  })
  if (!targetUser) {
    return NextResponse.json({ success: false, error: 'کاربر متناظر این نمونه یافت نشد' }, { status: 404 })
  }

  // 2. Load schedule and compute today's row.
  const schedule = await loadSchedule(targetUser.id)
  const weekday = tehranWeekday()
  const today = todayRow(schedule, weekday)

  // 3. Fetch live sessions for limited-station detection.
  //    Errors from the fan-out are tolerated: a station we can't reach is
  //    not marked as limited (conservative — better to show a station than
  //    to silently hide it because the console was momentarily unreachable).
  let limited = new Set<string>()
  try {
    const { sessions } = await getSessionsFor([instance])
    limited = limitedStations(
      sessions.map((s) => ({ station: s.station, detail: s.detail ?? null })),
    )
  } catch {
    // Tolerate upstream errors — return targets without limited annotation
  }

  // 4. Build the target list.
  const allStations = stationsOfInstance(instanceKey)
  const targets = buildTargetList(today.stations, station, limited, allStations)
  const autoTarget = pickTarget(today.stations, station, limited)

  const response: Record<string, unknown> = {
    success: true,
    weekday,
    targets,
    current: station,
    autoTarget,
    autoMove: today.autoMove,
    // `short` echoed back for the caller's convenience (optional field)
    ...(short ? { short } : {}),
  }

  // OWNER additionally receives every station in the instance for override.
  if (gate.scope.kind === 'all') {
    response.allStations = allStations
  }

  return NextResponse.json(response)
}
