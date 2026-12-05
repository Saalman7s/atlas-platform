// POST /api/console/actions/new — card ۵۷'s bridge for the «جدید» (new
// manager turn) button. Same gate/CSRF/nonce/step-up shape as `wake`
// (card ۴۸), copied from `../wake/route.ts`: `isAllowedOrigin` ⇒
// `getConsoleGate` ⇒ `consumeConsoleNonce` ⇒ `verifyUnlockToken(…,
// 'spawn')` ⇒ rate-limit (upstream's, not re-implemented here) ⇒ upstream
// call ⇒ `KNOWN_ERROR_STATUSES`.
//
// 🔴 م‌۷ — no fifth verb: the role's chain state, read FRESH from
// `GET /chains` (never from the client), decides ONE of the two verbs
// session-console already has — a live/half-done self wakes (card ۴۷); a
// fully closed chain gets a successor (card ۵۵). The request body from
// the browser is `{ code }` plus an OPTIONAL `station` (A3) — `cwd`/
// `model`/flag still never cross this boundary (م‌۶, DESIGN.md §۴-۱).
// A3: `station` is validated against the caller's instance own allowed
// list (`stationsOfInstance`, the SMART_ORG_STATION_LINUX_USERS gate) and
// rejected otherwise; the spawn step-up (console gate + one-time nonce +
// `issueUnlockToken('spawn')` HMAC-verified upstream) is unchanged.
import { NextRequest, NextResponse } from 'next/server'
import {
  getConsoleGate,
  consoleNotFound,
  isAllowedOrigin,
  consumeConsoleNonce,
  CONSOLE_NONCE_HEADER,
  issueUnlockToken,
  assertInstanceInScope,
  defaultInstanceKey,
} from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { getChains, getRoles, ConsoleUpstreamError } from '@/lib/console/client'
import { consoleWriteFetch, clientIp, isValidStation } from '../_lib'
import { stationsOfInstance } from '@/lib/console/station-move/schedule'
import { newSessionErrorMessage } from '@/app/dashboard/chat/components/new-session/strings'

export const dynamic = 'force-dynamic'

const CODE_PATTERN = /^[A-Za-z][A-Za-z0-9]*$/

interface NewBody {
  code?: string
  /** کارت ۶۲: نمونه‌ی هدف — بی این فیلد (UI کارت ۶۶ هنوز نمی‌فرستدش)
   * پیش‌فرض نمونه‌ی پیش‌فرض/پس‌روی‌سازگار است. */
  instance?: string
  /** A3: ایستگاهِ دلخواه برای spawn — اختیاری. فقط وقتی در فهرست ایستگاه‌های
   * مجازِ instance ی caller باشد پذیرفته می‌شود؛ وگرنه reject (400). بی این
   * فیلد رفتار امروز (ایستگاه از زنجیره/نقش) بیت‌به‌بیت حفظ می‌شود. */
  station?: string
}

/** Upstream HTTP statuses this route trusts and forwards as-is (`wake`'s
 * own posture, plus `422`/`409` for the successor-specific codes) —
 * anything else degrades to `502` so an upstream shape this route has
 * never seen fails loud in logs rather than reaching the panel silently
 * wrong. */
const KNOWN_ERROR_STATUSES = new Set([409, 422, 429, 502, 503])

/**
 * 🔴 Improvement over the card's literal ask: a short-lived in-process
 * lock, keyed by role code — the card's non-negotiable test ۶ ("دو
 * کلیکِ هم‌زمان ⇒ یک کد، نه دو") is tested with two concurrent `curl`s,
 * which can each carry their OWN valid nonce (a double-click the browser
 * never debounces, or two operators racing the same role). Relying on
 * the nonce store's one-time consumption alone does not cover that case
 * — this does, independent of the client's own disable-while-pending
 * guard in `new-session-dialog.tsx`. Cleared in `finally`, never left
 * stuck on a throw.
 */
const inFlightCodes = new Set<string>()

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
  const audit = (result: 'OK' | 'ERROR' | 'DENY', upperCode: string | undefined, extra?: Record<string, unknown>) =>
    logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      sessionShortId: upperCode,
      verb: 'NEW_SESSION',
      result,
      argv: extra,
    })

  const body = (await req.json().catch(() => null)) as NewBody | null
  const code = body?.code?.trim()
  if (!code || !CODE_PATTERN.test(code)) {
    await audit('ERROR', undefined, { reason: 'invalid_input' })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }
  const upperCode = code.toUpperCase()

  // SMO-M30/7: folded into the session condition - an authenticated
  // gate with a registered device IS write/spawn/destructive authority
  // now (no separate 15-minute OTP step-up). Still mints the same
  // HMAC token `services/session-console` independently verifies -
  // only the trigger for minting it changed, not the wire contract.
  const unlockToken = issueUnlockToken(gate.user.id, 'spawn')

  const instanceKey = body?.instance?.trim() || defaultInstanceKey()
  if (!assertInstanceInScope(gate, instanceKey)) {
    await audit('ERROR', upperCode, { reason: 'instance_out_of_scope', instance: instanceKey, scope: gate.scope.kind })
    return consoleNotFound()
  }
  const instance = getConsoleInstance(instanceKey)
  if (!instance || !instance.token) {
    await audit('ERROR', upperCode, { reason: 'not_configured', instance: instanceKey })
    return NextResponse.json({ success: false, configured: false, error: 'کنسول تنظیم نشده است' })
  }

  // A3: `station` اختیاری — فقط اگر (الف) فرمت معتبر داشته باشد و (ب) در
  // فهرست ایستگاه‌های مجازِ همین instance باشد (stationsOfInstance همان
  // gate ی SMART_ORG_STATION_LINUX_USERS است که move-targets استفاده می‌کند).
  // step-up کلاس spawn + OWNER همین‌جا برقرار است: گیت کنسول (OWNER/PlatformAdmin
  // یا عضوِ دارای linuxUser با دستگاه pin‌شده) + nonce یک‌بارمصرف + issueUnlockToken
  // ('spawn') که خودِ session-console HMAC آن را verify می‌کند — مکانیزم تازه‌ای
  // ساخته نمی‌شود، همان chain موجود است. ایستگاه نامعتبر ⇒ reject، هرگز حدس.
  const station = body?.station?.trim() || null
  if (station) {
    const allowedStations = stationsOfInstance(instanceKey).map((s) => s.id)
    if (!isValidStation(station) || !allowedStations.includes(station)) {
      await audit('DENY', upperCode, { code: upperCode, reason: 'station_not_allowed', station, instance: instanceKey, scope: gate.scope.kind })
      return NextResponse.json(
        { success: false, code: 'station_not_allowed', error: newSessionErrorMessage('station_not_allowed') },
        { status: 400 }
      )
    }
  }

  // کلیدِ قفل به نمونه هم مقید است — دو کاربرِ نمونه‌های جداگانه با کدِ
  // تصادفاً یکسان نباید قفل همدیگر را بگیرند.
  const lockKey = `${instanceKey}:${upperCode}`
  if (inFlightCodes.has(lockKey)) {
    await audit('DENY', upperCode, { code: upperCode, reason: 'request_in_progress', instance: instanceKey })
    return NextResponse.json(
      { success: false, code: 'request_in_progress', error: newSessionErrorMessage('request_in_progress') },
      { status: 409 }
    )
  }
  inFlightCodes.add(lockKey)

  try {
    // م‌۷: تصمیمِ wake-یا-successor از `GET /chains` سرویس خوانده می‌شود،
    // نه از ورودیِ کلاینت.
    let chains
    try {
      chains = await getChains(instance)
    } catch (error) {
      await audit('ERROR', upperCode, { message: error instanceof Error ? error.message : String(error) })
      if (error instanceof ConsoleUpstreamError) {
        return NextResponse.json({ success: false, error: 'کنسول در دسترس نیست' }, { status: 200 })
      }
      return NextResponse.json({ success: false, error: 'خطای غیرمنتظره' }, { status: 200 })
    }

    const chain = chains.find((c) => c.code === upperCode)
    if (!chain) {
      await audit('ERROR', upperCode, { code: upperCode, reason: 'no_such_chain' })
      return NextResponse.json(
        { success: false, code: 'no_such_chain', error: newSessionErrorMessage('no_such_chain') },
        { status: 422 }
      )
    }

    if (chain.self && chain.self.station && chain.self.id) {
      // مسیر wake (م‌۷: عضوِ زنده یا نیمه‌کاره). ایستگاه همیشه از زنجیره
      // می‌آید — `station` ی کلاینت روی این مسیر بی‌اثر است (سشنِ موجود
      // همان ایستگاهِ خودش را دارد).
      const wakeStation = chain.self.station
      const short = chain.self.id
      const { status, json } = await consoleWriteFetch(instance, `/sessions/${wakeStation}/${short}/wake`, unlockToken as string, {})
      await audit(status === 200 ? 'OK' : 'ERROR', upperCode, {
        code: upperCode,
        mode: 'wake',
        station: wakeStation,
        short,
        upstreamStatus: status,
        instance: instanceKey,
        scope: gate.scope.kind,
      })
      if (status === 200) {
        return NextResponse.json({ success: true, mode: 'wake', station: wakeStation, short, woken: json?.woken === true })
      }
      const upstreamCode = (json?.error as string) ?? 'unknown'
      const httpStatus = KNOWN_ERROR_STATUSES.has(status) ? status : 502
      return NextResponse.json(
        {
          success: false,
          mode: 'wake',
          code: upstreamCode,
          error: newSessionErrorMessage(upstreamCode, {
            availableMb: (json?.availableMb as number | null) ?? null,
            requiredMb: (json?.requiredMb as number | null) ?? null,
          }),
        },
        { status: httpStatus }
      )
    }

    // مسیر successor (م‌۷: همه‌ی اعضا بسته). `prompt` هرگز از کلاینت
    // نمی‌آید (بدنه‌ی درخواست فقط `code` است) — بهترین تلاش از
    // `GET /roles`ی خودِ کارت ۵۶ (`firstTurnHint`)، بی شکستِ مسیر اگر آن
    // فهرست در دسترس نبود یا این کد را نداشت.
    let roleLabel: string | null = null
    let firstTurnHint: string | null = null
    try {
      const { roles } = await getRoles(instance)
      const role = roles.find((r) => r.code === upperCode) ?? null
      roleLabel = role?.label ?? null
      firstTurnHint = role?.firstTurnHint?.trim() || null
    } catch {
      // best effort — نبودش فقط prompt را به fallback می‌برد.
    }
    const prompt = firstTurnHint || (roleLabel ? `نقش «${roleLabel}» را ادامه بده.` : 'کارتابل نقش را بخوان و ادامه بده.')

    const { status, json } = await consoleWriteFetch(instance, `/chains/${upperCode}/successor`, unlockToken as string, {
      prompt,
      // A3: فقط وقتی کاربر ایستگاه انتخاب کرده — بی این فیلد بدنه‌ی upstream
      // بیت‌به‌بیت همان امروز است (session-console هنوز این فیلد را نمی‌خواند؛
      // ایستگاه از respawnFlags عضو مرده می‌آید). ارسالش امن است چون همین
      // route آن را در فهرست ایستگاه‌های مجازِ instance validate کرده است.
      ...(station ? { station } : {}),
    })
    await audit(status === 200 ? 'OK' : 'ERROR', upperCode, {
      code: upperCode,
      mode: 'successor',
      upstreamStatus: status,
      newShortId: json?.shortId ?? null,
      instance: instanceKey,
      scope: gate.scope.kind,
    })
    if (status === 200) {
      return NextResponse.json({
        success: true,
        mode: 'successor',
        name: json?.name ?? null,
        shortId: json?.shortId ?? null,
        station: json?.station ?? null,
      })
    }
    const upstreamCode = (json?.error as string) ?? 'unknown'
    const httpStatus = KNOWN_ERROR_STATUSES.has(status) ? status : 502
    return NextResponse.json(
      { success: false, mode: 'successor', code: upstreamCode, error: newSessionErrorMessage(upstreamCode) },
      { status: httpStatus }
    )
  } catch (error) {
    await audit('ERROR', upperCode, { message: error instanceof Error ? error.message : String(error) })
    if (error instanceof ConsoleUpstreamError) {
      return NextResponse.json({ success: false, error: 'کنسول در دسترس نیست' }, { status: 200 })
    }
    return NextResponse.json({ success: false, error: 'خطای غیرمنتظره' }, { status: 200 })
  } finally {
    inFlightCodes.delete(lockKey)
  }
}
