// app/api/chat/[id]/attach — card ۴۹. `POST` attaches a chat conversation
// to a live console session (`ChatConversation.consoleStation`/
// `consoleShortId`); `DELETE` detaches it (clears both, NULL — a future
// send on this conversation goes back through the gateway).
//
// 🔴 Two gates, BOTH required, in this order:
//  ۱. the console gate (`getConsoleGate` — OWNER/PlatformAdmin + a pinned
//     device, same as every `api/console/**` route). Denied ⇒ `404`, never
//     `403` — the console's existence must never leak to an unauthorized
//     caller, same posture `consoleNotFound()` already documents.
//  ۲. conversation ownership (`getConversationAccess`'s `owner` kind). A
//     workspace OWNER/ADMIN who can only READ someone else's conversation
//     (`read_only`) gets `403`, exactly like `messages/route.ts` today — a
//     `404` here would be a lie, since they already see this conversation's
//     content through `GET /api/chat/[id]`.
//
// Same Origin allow-list + one-time nonce CSRF shape as every write verb
// under `api/console/actions/**`. Unlike those routes, attach/detach never
// call a session-console WRITE verb and so need NO step-up `console_unlock`
// cookie — the only upstream call here is `GET /sessions` (a read), used to
// prove the target session actually exists RIGHT NOW (card's own 🔴 "از
// بدنه اعتماد نکن": `station`/`short` come from the request body, but
// their existence is never taken on the body's word alone).
import { NextRequest, NextResponse } from 'next/server'
import {
  getConsoleGate,
  consoleNotFound,
  isAllowedOrigin,
  consumeConsoleNonce,
  CONSOLE_NONCE_HEADER,
  type ConsoleGateUser,
} from '@/lib/console/auth'
import { isValidStation, isValidShortId, clientIp } from '@/app/api/console/actions/_lib'
import { getSessions } from '@/lib/console/client'
import { logConsoleAudit } from '@/lib/console/audit'
import { currentUser } from '@/lib/current-user'
import { getConversationAccess } from '@/lib/ai/authz'
import { chatApiError } from '@/lib/ai/errors'
import { db, type ChatConversation } from '@/lib/db'

export const dynamic = 'force-dynamic'

function jsonResponse(body: unknown, status: number): Response {
  return NextResponse.json(body, { status })
}

type CommonResolution =
  | { ok: true; gate: { user: ConsoleGateUser }; conversation: ChatConversation }
  | { ok: false; response: Response }

async function resolveCommon(req: NextRequest, conversationId: string): Promise<CommonResolution> {
  if (!isAllowedOrigin(req)) {
    return { ok: false, response: jsonResponse({ success: false, error: 'origin نامعتبر' }, 403) }
  }

  const gate = await getConsoleGate(req)
  if (!gate.ok) return { ok: false, response: consoleNotFound() }

  const nonce = req.headers.get(CONSOLE_NONCE_HEADER)
  if (!consumeConsoleNonce(nonce, gate.user.id)) {
    return { ok: false, response: jsonResponse({ success: false, error: 'nonce نامعتبر' }, 403) }
  }

  // `getConsoleGate` already re-ran `currentUser()` once — called again
  // here only to get the extra fields (`workspaceId`/`role`) ownership
  // needs that `ConsoleGateUser` deliberately doesn't carry. Same
  // double-call shape `app/api/console/actions/successor/route.ts` uses
  // for the same reason.
  const sessionUser = await currentUser()
  if (!sessionUser?.id) return { ok: false, response: consoleNotFound() }

  const access = await getConversationAccess(conversationId, sessionUser)
  if (access.kind === 'not_found') {
    return { ok: false, response: jsonResponse(chatApiError('not_found', 404), 404) }
  }
  if (access.kind === 'read_only') {
    return { ok: false, response: jsonResponse(chatApiError('read_only', 403), 403) }
  }

  return { ok: true, gate, conversation: access.conversation }
}

interface AttachBody {
  station?: string
  short?: string
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const common = await resolveCommon(req, id)
  if (!common.ok) return common.response
  const { gate, conversation } = common

  const ip = clientIp(req)
  const ua = req.headers.get('user-agent')

  const body = (await req.json().catch(() => null)) as AttachBody | null
  const station = body?.station?.trim()
  const short = body?.short?.trim()
  if (!station || !short || !isValidStation(station) || !isValidShortId(short)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'ATTACH',
      result: 'ERROR',
      argv: { reason: 'invalid_input' },
    })
    return jsonResponse({ success: false, error: 'ورودی نامعتبر' }, 400)
  }

  // 🔴 Never trust the body for existence — a fresh `getSessions()` THIS
  // request, same "شاهد، نه ادعا" posture `services/session-console`'s own
  // write verbs use for their target lookup.
  let sessions
  try {
    sessions = await getSessions()
  } catch (error) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'ATTACH',
      result: 'ERROR',
      argv: { reason: 'upstream_error', message: error instanceof Error ? error.message : String(error) },
    })
    return jsonResponse({ success: false, error: 'کنسول در دسترس نیست' }, 502)
  }
  const target = sessions.find((s) => s.station === station && s.id === short)
  if (!target) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'ATTACH',
      result: 'DENY',
      argv: { reason: 'session_not_found' },
    })
    return jsonResponse({ success: false, error: 'سشن یافت نشد' }, 404)
  }

  await db.chatConversation.update({
    where: { id: conversation.id },
    data: { consoleStation: station, consoleShortId: short },
  })

  await logConsoleAudit({
    actorUserId: gate.user.id,
    actorIp: ip,
    userAgent: ua,
    station,
    sessionShortId: short,
    sessionName: target.name ?? null,
    verb: 'ATTACH',
    result: 'OK',
    argv: { conversationId: conversation.id },
  })

  return jsonResponse({ success: true, station, short }, 200)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const common = await resolveCommon(req, id)
  if (!common.ok) return common.response
  const { gate, conversation } = common

  const ip = clientIp(req)
  const ua = req.headers.get('user-agent')
  const previousStation = conversation.consoleStation
  const previousShortId = conversation.consoleShortId

  await db.chatConversation.update({
    where: { id: conversation.id },
    data: { consoleStation: null, consoleShortId: null },
  })

  await logConsoleAudit({
    actorUserId: gate.user.id,
    actorIp: ip,
    userAgent: ua,
    station: previousStation,
    sessionShortId: previousShortId,
    verb: 'DETACH',
    result: 'OK',
    argv: { conversationId: conversation.id },
  })

  return jsonResponse({ success: true }, 200)
}
