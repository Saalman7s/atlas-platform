// POST /api/console/actions/successor — card ۳۰'s "جانشین در زنجیره‌ی
// موجود" verb (DESIGN.md §۴-۱, جواب A3). Same gate/CSRF/step-up shape as
// `message`/`stop`, class `spawn`, PLUS the one extra step those two don't
// have: approval (step ۶). `services/session-console` has no database and
// no `PermissionGrant` of its own, so the approval decision is made HERE,
// before the upstream call ever happens — a request that is only queued
// never reaches `services/session-console` at all.
import { NextRequest, NextResponse } from 'next/server'
import {
  getConsoleGate,
  consoleNotFound,
  isAllowedOrigin,
  consumeConsoleNonce,
  CONSOLE_NONCE_HEADER,
  verifyUnlockToken,
  UNLOCK_COOKIE,
  hasCapability,
  CONSOLE_APPROVE_SUCCESSOR,
  assertInstanceInScope,
  defaultInstanceKey,
} from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { currentUser } from '@/lib/current-user'
import { db } from '@/lib/db'
import { consoleWriteFetch, clientIp, ConsoleUpstreamError } from '../_lib'

export const dynamic = 'force-dynamic'

const CODE_PATTERN = /^[A-Za-z][A-Za-z0-9]*$/

interface SuccessorBody {
  code?: string
  prompt?: string
  /** کارت ۶۲: نمونه‌ی هدف — بی این فیلد (UI کارت ۶۶ هنوز نمی‌فرستدش)
   * پیش‌فرض نمونه‌ی پیش‌فرض/پس‌روی‌سازگار است. */
  instance?: string
}

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ success: false, error: 'origin نامعتبر' }, { status: 403 })
  }

  const gate = await getConsoleGate(req)
  if (!gate.ok) return consoleNotFound()

  const nonce = req.headers.get(CONSOLE_NONCE_HEADER)
  if (!consumeConsoleNonce(nonce, gate.user.id)) {
    return NextResponse.json({ success: false, error: 'nonce نامعتبر' }, { status: 403 })
  }

  const ip = clientIp(req)
  const ua = req.headers.get('user-agent')

  const body = (await req.json().catch(() => null)) as SuccessorBody | null
  const code = body?.code?.trim()
  const prompt = body?.prompt

  if (!code || !CODE_PATTERN.test(code) || typeof prompt !== 'string' || !prompt.trim()) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      sessionShortId: code,
      verb: 'SPAWN_REQUEST',
      result: 'ERROR',
      argv: { reason: 'invalid_input' },
    })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  const unlockToken = req.cookies.get(UNLOCK_COOKIE)?.value ?? null
  const unlock = verifyUnlockToken(unlockToken, gate.user.id, 'spawn')
  if (!unlock) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      sessionShortId: code,
      verb: 'SPAWN_REQUEST',
      result: 'DENY',
      argv: { reason: 'no_unlock' },
    })
    return NextResponse.json(
      { success: false, error: 'نیاز به تایید دومرحله‌ای', requiresUnlock: true, verbClass: 'spawn' },
      { status: 403 }
    )
  }

  // 🔴 DESIGN.md §۴-۱ step ۶: approval needs `console.successor.approve`
  // on the actor's OWN membership. `PermissionGrant` is membership-scoped
  // (schema.prisma), so an actor with no active membership (e.g. a
  // PlatformAdmin with no Membership row) can never hold the capability —
  // their request is `queued`, exactly like anyone else without the grant.
  // Requester === approver is ALLOWED (card's own words), logged as
  // `selfApproved: true` so the audit trail still shows it happened.
  const sessionUser = await currentUser()
  const membershipId = sessionUser?.membershipId
  const grants = membershipId
    ? await db.permissionGrant.findMany({ where: { membershipId }, select: { capability: true } })
    : []
  const approved = hasCapability(grants, CONSOLE_APPROVE_SUCCESSOR)

  if (!approved) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      sessionShortId: code,
      verb: 'SPAWN_REQUEST',
      result: 'DENY',
      argv: { code, prompt, outcome: 'queued' },
    })
    return NextResponse.json({ success: false, queued: true, error: 'درخواست ثبت شد؛ منتظر تایید کارشناس فنی/اپراتور' })
  }

  await logConsoleAudit({
    actorUserId: gate.user.id,
    actorIp: ip,
    userAgent: ua,
    sessionShortId: code,
    verb: 'SPAWN_REQUEST',
    result: 'OK',
    argv: { code, prompt, outcome: 'approved', selfApproved: true },
  })

  const instanceKey = body?.instance?.trim() || defaultInstanceKey()
  if (!assertInstanceInScope(gate, instanceKey)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      sessionShortId: code,
      verb: 'SPAWN',
      result: 'ERROR',
      argv: { reason: 'instance_out_of_scope', instance: instanceKey, scope: gate.scope.kind },
    })
    return consoleNotFound()
  }
  const instance = getConsoleInstance(instanceKey)
  if (!instance || !instance.token) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      sessionShortId: code,
      verb: 'SPAWN',
      result: 'ERROR',
      argv: { reason: 'not_configured', instance: instanceKey },
    })
    return NextResponse.json({ success: false, configured: false, error: 'کنسول تنظیم نشده است' })
  }

  try {
    const { status, json } = await consoleWriteFetch(instance, `/chains/${code}/successor`, unlockToken as string, { prompt })

    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      sessionShortId: code,
      sessionName: (json?.name as string) ?? null,
      verb: 'SPAWN',
      result: status === 200 ? 'OK' : 'ERROR',
      argv: { code, prompt, upstreamStatus: status, newShortId: json?.shortId ?? null, instance: instanceKey, scope: gate.scope.kind },
    })

    if (status === 422) {
      return NextResponse.json({ success: false, error: 'زنجیره‌ای با این کد وجود ندارد' }, { status: 422 })
    }
    if (status !== 200) {
      return NextResponse.json({ success: false, error: (json?.error as string) ?? 'خطای کنسول' }, { status: 502 })
    }
    return NextResponse.json({ success: true, name: json?.name ?? null, shortId: json?.shortId ?? null })
  } catch (error) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      sessionShortId: code,
      verb: 'SPAWN',
      result: 'ERROR',
      argv: { code, prompt, message: error instanceof Error ? error.message : String(error), instance: instanceKey, scope: gate.scope.kind },
    })
    if (error instanceof ConsoleUpstreamError) {
      return NextResponse.json({ success: false, error: 'کنسول در دسترس نیست' }, { status: 200 })
    }
    return NextResponse.json({ success: false, error: 'خطای غیرمنتظره' }, { status: 200 })
  }
}
