// app/api/staff-access — card ۱۷. GET/POST/DELETE for the per-person
// station/route assignment (`StaffAiAccess`). Pattern copied from
// `app/api/users/route.ts` (same `OWNER|ADMIN`-only gate, `workspaceId`
// always from the session, Persian `err()` body) — this is an admin
// management endpoint, not part of the `app/api/chat/**` family, so it
// does NOT use `lib/ai/errors.ts`'s `ChatApiError` shape.
//
// Auth gate is `proxy.ts` — an unauthenticated request never reaches here
// (401 from the proxy); `currentUser()` below is defence in depth and the
// only source of `workspaceId`/`role`.
import { NextRequest, NextResponse } from 'next/server'
import { db, AiRoute, WorkspaceRole } from '@/lib/db'
import { currentUser } from '@/lib/current-user'
import { isValidStaffStation, isValidAiRoute, probeOwnerRouteLive } from '@/lib/ai/staff-access'

/**
 * Card ۴۳: `station` (per the schema's own comment on `StaffAiAccess.station`)
 * is ALWAYS either a known Claude station or the reserved `"pool"` id — it
 * has no meaning for any route other than `CLAUDE_CODE_OWNER` (route ۱ is
 * the only route this app gates by station; `app/api/chat/route.ts` reads
 * `OLLAMA`/`ANTHROPIC_API` access from the gateway/`isKnownOllamaModel`,
 * never from `StaffAiAccess`). A row combining a station with any other
 * route is therefore never meaningful — and, before this card, it was
 * actively dangerous: `assertStationAllowed` matched on `station` alone,
 * so a `(pool, OLLAMA)` row silently unlocked route ۱ too (SMO-M13's
 * independent verify, attack d). Rejecting the combination at the one
 * write path closes the hole at its source, not just at the read gate.
 */
function isValidStationRouteCombo(route: AiRoute): boolean {
  return route === AiRoute.CLAUDE_CODE_OWNER
}

/**
 * کارت ۶۰ — شکل نام کاربر لینوکس (قاعده‌ی `useradd`): با حرف کوچک یا `_`
 * شروع شود، سپس حداکثر ۳۱ نویسه از حروف کوچک/رقم/`_`/`-` (جمعاً ≤۳۲).
 */
const LINUX_USER_PATTERN = /^[a-z_][a-z0-9_-]{0,31}$/

/** برگشتیِ `normalizeLinuxUser` برای ورودی رد‌شده — تمایزش از `null` (یعنی
 * «عمداً خالی شد») لازم است چون هر دو یک مقدار falsy نیستند. */
export const INVALID_LINUX_USER = Symbol('invalid-linux-user')

/**
 * کارت ۶۰ — نرمال‌سازی + اعتبارسنجی سمت سرور برای `User.linuxUser`. این
 * مقدار یک هویت امنیتی است (تعیین می‌کند چت/کنسول این شخص با کدام uid
 * اجرا شود)، پس فقط چک UI کافی نیست. رشته‌ی خالی/فقط‌فاصله یا `null`/
 * `undefined` ⇒ `null` (یعنی «این شخص دستگاهی ندارد»)؛ هر چیز دیگر که با
 * الگوی بالا جور نشود ⇒ `INVALID_LINUX_USER`. تابع خالص و بی وابستگی به DB
 * یا next/server — برای تست بدون سرور (کارت ۶۰، تست ۳) از همین فایل صادر
 * می‌شود.
 */
export function normalizeLinuxUser(raw: unknown): string | null | typeof INVALID_LINUX_USER {
  if (raw === null || raw === undefined) return null
  if (typeof raw !== 'string') return INVALID_LINUX_USER
  const trimmed = raw.trim()
  if (trimmed === '') return null
  return LINUX_USER_PATTERN.test(trimmed) ? trimmed : INVALID_LINUX_USER
}

export const dynamic = 'force-dynamic'

const MANAGER_ROLES: WorkspaceRole[] = [WorkspaceRole.OWNER, WorkspaceRole.ADMIN]

function err(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status })
}

const grantSelect = {
  id: true,
  membershipId: true,
  station: true,
  route: true,
  maxDailyMessages: true,
  grantedByUserId: true,
  createdAt: true,
  revokedAt: true,
} as const

/** `membershipId` must belong to the viewer's OWN workspace — never a
 * workspace id from the request. A mismatch is `404`, not `403`: existence
 * of another workspace's membership is not confirmed either way (same
 * reasoning as `lib/ai/authz.ts`'s read rule). */
async function loadMembershipInWorkspace(membershipId: string, workspaceId: string) {
  return db.membership.findFirst({
    where: { id: membershipId, workspaceId },
    // `user.linuxUser` اینجا هم بار می‌شود چون GET (کارت ۶۰) آن را در پاسخ
    // برمی‌گرداند و PATCH (کارت ۶۰) بی یک کوئری جدا به `userId` برای
    // نوشتن نیاز دارد — POST/DELETE این فیلد را نادیده می‌گیرند.
    select: { id: true, userId: true, user: { select: { linuxUser: true } } },
  })
}

// GET /api/staff-access?membershipId=... — active grants for one member.
export async function GET(req: NextRequest) {
  const user = await currentUser()
  if (!user?.id) return err('احراز هویت نشدید', 401)
  if (!user.workspaceId) return err('محیط کاری مشخص نشده', 400)
  if (!user.role || !MANAGER_ROLES.includes(user.role)) {
    return err('فقط مالک یا ادمین محیط کاری دسترسی به این بخش دارند', 403)
  }

  const membershipId = new URL(req.url).searchParams.get('membershipId')?.trim()
  if (!membershipId) return err('membershipId الزامی است', 400)

  const membership = await loadMembershipInWorkspace(membershipId, user.workspaceId)
  if (!membership) return err('عضو یافت نشد', 404)

  const grants = await db.staffAiAccess.findMany({
    where: { membershipId, revokedAt: null },
    select: grantSelect,
    orderBy: { createdAt: 'asc' },
  })

  // Only probe the gateway for rows that actually need it — a member with
  // no CLAUDE_CODE_OWNER grant never pays for a round-trip that can't
  // change their answer.
  const needsProbe = grants.some((g) => g.route === AiRoute.CLAUDE_CODE_OWNER)
  const gatewayLive = needsProbe ? await probeOwnerRouteLive(user.workspaceId, membership.userId) : null

  return NextResponse.json({
    success: true,
    data: grants.map((g) => ({
      ...g,
      gatewayLive: g.route === AiRoute.CLAUDE_CODE_OWNER ? gatewayLive : null,
    })),
    // کارت ۶۰: در سطح بالای پاسخ، نه داخل `grantSelect` — این فیلد روی
    // `User` است، نه `StaffAiAccess`. `viewerRole` هم همین‌جا برمی‌گردد چون
    // دیالوگ (`ai-access-dialog.tsx`) هیچ راه دیگری برای دانستن نقش بیننده
    // ندارد (فقط `member` prop می‌گیرد؛ `_hooks.ts`/`users-table.tsx` مال
    // این کارت نیستند) و «فقط OWNER می‌نویسد» باید در UI هم اعمال شود.
    linuxUser: membership.user.linuxUser,
    viewerRole: user.role,
  })
}

// POST /api/staff-access — create or re-grant one (membership, station).
// Body: { membershipId, station, route, maxDailyMessages? }
export async function POST(req: NextRequest) {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)
  if (!viewer.workspaceId) return err('محیط کاری مشخص نشده', 400)
  if (!viewer.role || !MANAGER_ROLES.includes(viewer.role)) {
    return err('فقط مالک یا ادمین محیط کاری می‌توانند دسترسی دستیار را تغییر دهند', 403)
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return err('داده نامعتبر', 422)
  }
  const b = body as Record<string, unknown>
  const membershipId = (b.membershipId as string | undefined)?.trim() ?? ''
  const station = (b.station as string | undefined)?.trim() ?? ''
  const route = b.route as string | undefined
  const maxDailyMessagesRaw = b.maxDailyMessages

  if (!membershipId) return err('membershipId الزامی است', 422)
  if (!station || !isValidStaffStation(station)) return err('ایستگاه نامعتبر است', 422)
  if (!route || !isValidAiRoute(route)) return err('مسیر نامعتبر است', 422)
  if (!isValidStationRouteCombo(route)) {
    return err('ترکیب ایستگاه و مسیر معنی ندارد: ایستگاه فقط برای مسیر ۱ (Claude Code) معتبر است', 400)
  }

  let maxDailyMessages: number | null = null
  if (maxDailyMessagesRaw !== undefined && maxDailyMessagesRaw !== null && maxDailyMessagesRaw !== '') {
    const n = Number(maxDailyMessagesRaw)
    if (!Number.isInteger(n) || n <= 0) return err('سقف روزانه باید عددی صحیح و مثبت باشد', 422)
    maxDailyMessages = n
  }

  const membership = await loadMembershipInWorkspace(membershipId, viewer.workspaceId)
  if (!membership) return err('عضو یافت نشد', 404)

  const existing = await db.staffAiAccess.findUnique({
    where: { membershipId_station: { membershipId, station } },
    select: { id: true },
  })

  const grant = existing
    ? await db.staffAiAccess.update({
        where: { id: existing.id },
        data: { route, maxDailyMessages, grantedByUserId: viewer.id, revokedAt: null },
        select: grantSelect,
      })
    : await db.staffAiAccess.create({
        data: { membershipId, station, route, maxDailyMessages, grantedByUserId: viewer.id },
        select: grantSelect,
      })

  await db.accessLog.create({
    data: {
      userId: viewer.id,
      workspaceId: viewer.workspaceId,
      action: existing ? 'UPDATE' : 'CREATE',
      entity: 'StaffAiAccess',
      entityId: grant.id,
    },
  })

  // CLAUDE_CODE_OWNER is a legal grant (SMO-M11's decision), but the
  // gateway's own `AI_HUB_HOME_TENANT_IDS` may not list this workspace yet
  // (card ۳۳ landed; that env step is separate and may still be pending) —
  // tell Saeed plainly instead of a silent grant that just 403s later.
  const gatewayLive =
    grant.route === AiRoute.CLAUDE_CODE_OWNER
      ? await probeOwnerRouteLive(viewer.workspaceId, membership.userId)
      : null

  return NextResponse.json({ success: true, data: { ...grant, gatewayLive } })
}

// DELETE /api/staff-access?membershipId=...&station=... — revoke (soft:
// `revokedAt`, the row stays — card's explicit "no delete" rule).
export async function DELETE(req: NextRequest) {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)
  if (!viewer.workspaceId) return err('محیط کاری مشخص نشده', 400)
  if (!viewer.role || !MANAGER_ROLES.includes(viewer.role)) {
    return err('فقط مالک یا ادمین محیط کاری می‌توانند دسترسی دستیار را تغییر دهند', 403)
  }

  const url = new URL(req.url)
  const membershipId = url.searchParams.get('membershipId')?.trim() ?? ''
  const station = url.searchParams.get('station')?.trim() ?? ''
  if (!membershipId || !station) return err('membershipId و station الزامی‌اند', 422)

  const membership = await loadMembershipInWorkspace(membershipId, viewer.workspaceId)
  if (!membership) return err('عضو یافت نشد', 404)

  const existing = await db.staffAiAccess.findUnique({
    where: { membershipId_station: { membershipId, station } },
    select: { id: true, revokedAt: true },
  })
  if (!existing) return err('این انتساب یافت نشد', 404)
  if (existing.revokedAt) {
    return NextResponse.json({ success: true, data: { id: existing.id, alreadyRevoked: true } })
  }

  const revoked = await db.staffAiAccess.update({
    where: { id: existing.id },
    data: { revokedAt: new Date() },
    select: grantSelect,
  })

  await db.accessLog.create({
    data: {
      userId: viewer.id,
      workspaceId: viewer.workspaceId,
      action: 'UPDATE',
      entity: 'StaffAiAccess',
      entityId: revoked.id,
    },
  })

  return NextResponse.json({ success: true, data: revoked })
}

// PATCH /api/staff-access — body: { membershipId, linuxUser }. Writes
// `User.linuxUser` for the membership's user (کارت ۶۰). A new method
// rather than a branch inside POST: POST/DELETE manage `StaffAiAccess`
// grant rows (station/route pairs) and already validate `station`+`route`
// as a pair unconditionally — folding an unrelated `User` field into that
// body would mean every POST call has to thread an "am I only setting
// linuxUser" escape hatch through logic that has nothing to do with it.
// PATCH keeps the two resources (and their very different write gates)
// apart in the same file, per the card's "either is fine, say why".
export async function PATCH(req: NextRequest) {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)
  if (!viewer.workspaceId) return err('محیط کاری مشخص نشده', 400)
  // 🔴 فقط OWNER می‌نویسد (کارت ۶۰، غیرقابل‌مذاکره) — این مقدار هویت
  // امنیتی است (کدام uid چت/کنسول این شخص را اجرا می‌کند)، نه یک فیلد
  // پروفایل؛ ADMIN با ۴۰۳ رد می‌شود، حتی اگر مدیر همین محیط کاری باشد.
  if (viewer.role !== WorkspaceRole.OWNER) {
    return err('فقط مالک محیط کاری می‌تواند کاربر لینوکس را تغییر دهد', 403)
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return err('داده نامعتبر', 422)
  }
  const b = body as Record<string, unknown>
  const membershipId = (b.membershipId as string | undefined)?.trim() ?? ''
  if (!membershipId) return err('membershipId الزامی است', 422)
  if (!('linuxUser' in b)) return err('فیلد linuxUser الزامی است', 422)

  const membership = await loadMembershipInWorkspace(membershipId, viewer.workspaceId)
  if (!membership) return err('عضو یافت نشد', 404)

  const normalized = normalizeLinuxUser(b.linuxUser)
  if (normalized === INVALID_LINUX_USER) {
    return err(
      'کاربر لینوکس نامعتبر است: فقط حروف کوچک انگلیسی، رقم، «_» و «-»؛ باید با حرف یا «_» شروع شود و حداکثر ۳۲ نویسه باشد',
      422,
    )
  }

  await db.user.update({ where: { id: membership.userId }, data: { linuxUser: normalized } })

  await db.accessLog.create({
    data: {
      userId: viewer.id,
      workspaceId: viewer.workspaceId,
      action: 'UPDATE',
      entity: 'User.linuxUser',
      entityId: membership.userId,
    },
  })

  return NextResponse.json({ success: true, data: { linuxUser: normalized } })
}
