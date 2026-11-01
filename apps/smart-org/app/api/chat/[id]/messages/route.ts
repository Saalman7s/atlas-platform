// app/api/chat/[id]/messages — send a message, stream the assistant's
// reply back as SSE passthrough (not buffered), persist the result.
//
// Only this conversation's owner may send (see `lib/ai/authz.ts`'s doc
// comment on `read_only` for why a workspace admin gets 403 here, not 404
// — they already know the conversation exists because they can read it).
import { NextRequest } from 'next/server'
import { AiRoute, ChatMessageStatus, ChatRole, WorkspaceRole, db, Prisma, type ChatConversation } from '@/lib/db'
import { chatApiError } from '@/lib/ai/errors'
import { getConversationAccess } from '@/lib/ai/authz'
import { getWorkspaceAiTenant } from '@/lib/ai/workspace-link'
import { sendChatMessage } from '@/lib/ai/hub-client'
import { currentUser } from '@/lib/current-user'
import { parseSseEvents, type AiHubEvent } from '@/lib/ai/sse'
import { requireRouteOneAccess } from '@/lib/ai/staff-access'
import { getConsoleGate, UNLOCK_COOKIE, assertInstanceInScope, defaultInstanceKey } from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { clientIp as consoleClientIp } from '@/app/api/console/actions/_lib'
import { resolveConsoleSendTarget, buildConsoleBridgeStream } from '@/lib/ai/console-bridge'

export const dynamic = 'force-dynamic'

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

/**
 * Wraps an upstream `ReadableStream` so this route notices when the
 * BROWSER stops reading (tab closed, network dropped, `curl` killed) via
 * the stream's own `cancel()` callback — the standard Web Streams signal
 * for "nobody wants this body any more" once it is handed to a `Response`.
 * Combined with `req.signal` below as a second, independent source (same
 * "whichever fires first, `AbortController.abort()` is idempotent"
 * reasoning `chat.service.ts` documents for its own two disconnect paths) —
 * belt-and-braces because this card found no documented guarantee that
 * either one alone fires in every Next.js/Node version.
 */
function toCancelableStream(source: ReadableStream<Uint8Array>, onCancel: () => void): ReadableStream<Uint8Array> {
  const reader = source.getReader()
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read()
      if (done) {
        controller.close()
        return
      }
      controller.enqueue(value)
    },
    cancel(reason) {
      onCancel()
      reader.cancel(reason).catch(() => {})
    },
  })
}

interface PersistArgs {
  assistantMessageId: string
  conversationId: string
  parseStream: ReadableStream<Uint8Array>
  abortSignal: AbortSignal
}

/**
 * Consumes the parsed (non-browser-facing) branch of the tee'd SSE stream
 * to completion and writes exactly one final update to the `ChatMessage`
 * row created before the gateway call. Never throws — any failure here
 * must still leave the row in a terminal, non-`STREAMING` state (card's 🔴
 * rule), so every exit path is wrapped.
 */
async function persistAssistantMessage({ assistantMessageId, conversationId, parseStream, abortSignal }: PersistArgs): Promise<void> {
  let outputText = ''
  let inputTokens = 0
  let outputTokens = 0
  const toolEvents: AiHubEvent[] = []
  let sawDone = false
  let errorMessage: string | null = null
  let errorCode: string | null = null
  // Card ۷ gap-closers: both round-tripped from the gateway's SSE stream,
  // neither persisted anywhere before this card (see the removed "KNOWN
  // GAP" note this block used to carry).
  let usageRecordId: string | null = null
  let providerSessionId: string | null = null
  // Card ۴۲: the real station that answered (after any pool failover) —
  // kept in `events` for troubleshooting only. Card ۳۶'s rule stands: the
  // chat UI (`message-bubble.tsx`'s `parseMessageEvents`) never reads this
  // key, so it is disclosed in the data without being disclosed in the UI.
  let realStation: string | null = null

  try {
    for await (const event of parseSseEvents(parseStream, abortSignal)) {
      switch (event.type) {
        case 'text_delta':
          outputText += event.text
          break
        case 'tool_event':
          toolEvents.push(event)
          break
        case 'usage':
          inputTokens = event.usage.inputTokens
          outputTokens = event.usage.outputTokens
          if (event.providerSessionId) providerSessionId = event.providerSessionId
          break
        case 'error':
          errorMessage = event.message
          errorCode = event.code ?? null
          break
        case 'done':
          sawDone = true
          if (event.usageRecordId) usageRecordId = event.usageRecordId
          if (event.station) realStation = event.station
          break
      }
      if (event.type === 'done' || event.type === 'error') break
    }
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : String(error)
  }

  // 🔴 Card's explicit rule: a message left STREAMING is an error state the
  // API must be able to close. `sawDone` with no in-band `error` is the
  // only path to DONE; everything else (abort, network failure, in-band
  // `error` event, the loop ending without `done`) is ERROR — chosen over
  // "DONE with partial text" because an aborted/failed answer is not a
  // complete one (see this card's report for the full reasoning). Partial
  // text is still kept in `content`, never discarded, so nothing the user
  // already saw streaming is lost from the row.
  const status = sawDone && !errorMessage ? ChatMessageStatus.DONE : ChatMessageStatus.ERROR
  const events =
    toolEvents.length > 0 || errorMessage || realStation
      ? {
          toolEvents,
          ...(errorMessage ? { error: { message: errorMessage, code: errorCode } } : {}),
          // Card ۴۲: kept so a real `ChatMessage` row can be traced back to
          // the station that actually answered it — see the `realStation`
          // declaration above for why the UI never reads this key.
          ...(realStation ? { station: realStation } : {}),
        }
      : undefined

  await db.chatMessage.update({
    where: { id: assistantMessageId },
    data: {
      content: outputText,
      status,
      inputTokens,
      outputTokens,
      events: events as Prisma.InputJsonValue | undefined,
      usageRecordId: usageRecordId ?? undefined,
    },
  })

  // Round-trip the provider's conversation handle (card ۷'s claude-runner
  // `--resume`) onto the conversation row, so the NEXT message sent in
  // this conversation sends it back (`app/api/chat/[id]/messages/route.ts`'s
  // POST handler already reads `conversation.providerSessionId` into
  // `sendChatMessage`'s `providerSessionId` argument — it was simply never
  // written until now). Only route ۱'s `usage` event ever carries one;
  // every other route leaves this a no-op. Never let a bookkeeping write
  // turn an otherwise-DONE message into a thrown error.
  if (providerSessionId) {
    try {
      await db.chatConversation.update({ where: { id: conversationId }, data: { providerSessionId } })
    } catch (error) {
      console.error('persistAssistantMessage: failed to store providerSessionId', error)
    }
  }
}

interface PersistConsoleBridgeArgs {
  assistantMessageId: string
  station: string
  short: string
  wokenFirst: boolean
  parseStream: ReadableStream<Uint8Array>
  abortSignal: AbortSignal
}

/**
 * Same shape/discipline as `persistAssistantMessage` above (card's 🔴 rule:
 * a `ChatMessage` left `STREAMING` is a bug), reading the SAME wire frames
 * `console-bridge.ts`'s stream emits via the SAME `parseSseEvents` — no
 * second parser. Differs in exactly two ways the card asks for: no
 * `usage`/`providerSessionId` round-trip (this path never produces one —
 * see the 🔴 comment on this route's `consoleStation` branch above), and
 * `events` always carries a `console: {station, short, wokenFirst}` block,
 * never conditionally omitted like the gateway branch's `toolEvents`.
 */
async function persistConsoleBridgeMessage({
  assistantMessageId,
  station,
  short,
  wokenFirst,
  parseStream,
  abortSignal,
}: PersistConsoleBridgeArgs): Promise<void> {
  let outputText = ''
  const toolEvents: AiHubEvent[] = []
  let sawDone = false
  let errorMessage: string | null = null
  let errorCode: string | null = null

  try {
    for await (const event of parseSseEvents(parseStream, abortSignal)) {
      switch (event.type) {
        case 'text_delta':
          outputText += event.text
          break
        case 'tool_event':
          toolEvents.push(event)
          break
        case 'error':
          errorMessage = event.message
          errorCode = event.code ?? null
          break
        case 'done':
          sawDone = true
          break
        // 'usage' is never emitted on this branch (no gateway call, no
        // UsageRecord) — if it ever is, treat it like any other unhandled
        // event: ignored, never a crash.
      }
      if (event.type === 'done' || event.type === 'error') break
    }
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : String(error)
  }

  const status = sawDone && !errorMessage ? ChatMessageStatus.DONE : ChatMessageStatus.ERROR

  await db.chatMessage.update({
    where: { id: assistantMessageId },
    data: {
      content: outputText,
      status,
      // عمدی، نه گپ: این شاخه هرگز درگاه را صدا نمی‌زند، پس توکن/هزینه‌ای
      // برای شمردن نیست — `usageRecordId` همیشه NULL می‌ماند (ستون پیش‌فرض).
      inputTokens: 0,
      outputTokens: 0,
      events: {
        toolEvents,
        console: { station, short, wokenFirst },
        ...(errorMessage ? { error: { message: errorMessage, code: errorCode } } : {}),
      } as unknown as Prisma.InputJsonValue,
    },
  })
}

/**
 * The `consoleStation`/`consoleShortId` branch of `POST`, split out only
 * because the function was already long — same ownership, same file, card
 * ۴۹'s own path. Pre-flight (gate, unlock class, fresh session lookup,
 * wake-if-needed) all happen BEFORE either `ChatMessage` row is created —
 * same posture as the gateway branch's earlier `route_not_allowed` 403
 * (reject before writing anything), so a rejected send leaves no row at
 * all, not a `STREAMING` one that then has to be unwound.
 */
async function handleConsoleBridgeSend(req: NextRequest, conversation: ChatConversation, content: string): Promise<Response> {
  // 🔴 Card ۴۱'s lesson, reapplied here: re-check the CONSOLE gate on every
  // send, not just once at attach time — the same reasoning as the
  // gateway branch's `requireRouteOneAccess` re-check just below this
  // function. Denied ⇒ 404, never 403 (the console's existence must never
  // leak), same posture as every `api/console/**` route.
  const gate = await getConsoleGate(req)
  if (!gate.ok) return jsonResponse(chatApiError('not_found', 404), 404)

  // کارت ۶۹ — نمونه‌ی این گفتگو: همان که در attach ذخیره شده، وگرنه
  // نمونه‌ی پیش‌فرض/پس‌روی‌سازگار (ردیف‌های قدیمی). پیش از هر
  // خواندن/نوشتن `assertInstanceInScope` — گفتگویی که به نمونه‌ی سعید
  // چسبیده با گیت own ی کارمند دیگر کار نمی‌کند (درست است، نه باگ).
  const instanceKey = conversation.consoleInstance ?? defaultInstanceKey()
  if (!assertInstanceInScope(gate, instanceKey)) {
    return jsonResponse(chatApiError('not_found', 404), 404)
  }
  const instance = getConsoleInstance(instanceKey)
  if (!instance || !instance.token) {
    return jsonResponse(chatApiError('not_found', 404), 404)
  }

  const station = conversation.consoleStation as string
  const short = conversation.consoleShortId as string
  const rawUnlock = req.cookies.get(UNLOCK_COOKIE)?.value ?? null
  const ip = consoleClientIp(req)
  const ua = req.headers.get('user-agent')

  const resolution = await resolveConsoleSendTarget({
    station,
    short,
    rawUnlockToken: rawUnlock,
    userId: gate.user.id,
    audit: { actorUserId: gate.user.id, actorIp: ip, userAgent: ua },
    instance,
  })

  if (resolution.kind === 'requires_unlock') {
    // 🔴 Card's own rule: EXACTLY the JSON shape `app/api/console/actions/
    // **` already returns for the same situation (`requiresUnlock: true,
    // verbClass`) — not `chatApiError`'s shape — because card ۵۰'s UI
    // reuses the SAME step-up dialog trigger for both subsystems.
    return jsonResponse(
      { success: false, error: 'نیاز به تایید دومرحله‌ای', requiresUnlock: true, verbClass: resolution.verbClass },
      403,
    )
  }
  if (resolution.kind === 'session_not_found') {
    return jsonResponse(chatApiError('not_found', 404, { message: 'سشن کنسول دیگر در دسترس نیست' }), 404)
  }
  if (resolution.kind === 'upstream_error') {
    return jsonResponse(chatApiError('provider_error', 502, { message: resolution.message }), 502)
  }
  if (resolution.kind === 'wake_failed') {
    // Card: "wake ناموفق ⇒ همان خطا به کلاینت، پیام فرستاده نشود" — forward
    // session-console's own body (carries `availableMb`/`requiredMb` for
    // `insufficient_memory`, etc.) almost verbatim rather than inventing a
    // thinner shape, so a future UI can reuse the same translation table
    // card ۴۸ builds for the console dashboard's own wake button.
    const status = resolution.status >= 400 && resolution.status < 600 ? resolution.status : 502
    const upstream = resolution.body ?? {}
    return jsonResponse({ success: false, ...upstream, error: (upstream.error as string) ?? 'wake_failed' }, status)
  }

  // resolution.kind === 'ready' — committed to sending. Same row order as
  // the gateway branch: USER row first, then the ASSISTANT placeholder
  // (`STREAMING`) whose id is this card's own idempotency anchor (no
  // upstream `Idempotency-Key` here — session-console's message verb has
  // no such concept — but the row itself still must never surface to the
  // client before it exists).
  await db.chatMessage.create({
    data: { conversationId: conversation.id, role: ChatRole.USER, content, status: ChatMessageStatus.DONE },
  })
  const assistantMessage = await db.chatMessage.create({
    data: { conversationId: conversation.id, role: ChatRole.ASSISTANT, content: '', status: ChatMessageStatus.STREAMING },
  })

  const abortController = new AbortController()
  const onReqAbort = () => abortController.abort()
  req.signal?.addEventListener('abort', onReqAbort)

  const sourceStream = buildConsoleBridgeStream({
    station,
    short,
    text: content,
    // 🔴 NOT `rawUnlock` — `resolveConsoleSendTarget`'s own resolved
    // message-class token (see that function's doc comment: a fresh
    // `write`-class mint when this send just woke the session, since a
    // `spawn`-class cookie fails session-console's own `write`-only check
    // on `/message`; the original write-class cookie, verbatim, otherwise).
    messageUnlockToken: resolution.messageUnlockToken,
    abortSignal: abortController.signal,
    audit: { actorUserId: gate.user.id, actorIp: ip, userAgent: ua },
    instance,
  })

  const [passthrough, parseBranch] = sourceStream.tee()
  const wrapped = toCancelableStream(passthrough, () => abortController.abort())

  void persistConsoleBridgeMessage({
    assistantMessageId: assistantMessage.id,
    station,
    short,
    wokenFirst: resolution.wokenFirst,
    parseStream: parseBranch,
    abortSignal: abortController.signal,
  }).finally(() => req.signal?.removeEventListener('abort', onReqAbort))

  return new Response(wrapped, {
    status: 200,
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    },
  })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user?.id) return jsonResponse(chatApiError('not_found', 404), 404)

  const { id } = await params
  const access = await getConversationAccess(id, user)
  if (access.kind === 'not_found') return jsonResponse(chatApiError('not_found', 404), 404)
  if (access.kind === 'read_only') return jsonResponse(chatApiError('read_only', 403), 403)
  const conversation = access.conversation

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonResponse(chatApiError('bad_request', 400, { message: 'بدنهٔ درخواست JSON معتبر نیست' }), 400)
  }
  const content =
    typeof body === 'object' && body !== null ? (body as Record<string, unknown>).content : undefined
  if (typeof content !== 'string' || !content.trim()) {
    return jsonResponse(chatApiError('bad_request', 400, { message: 'content الزامی است' }), 400)
  }

  // کارت ۴۹ — گفتگوی چسبیده به یک سشن کنسول: یک شاخه‌ی کاملاً جدا، نه یک
  // مسیر جدا. 🔴 درگاه هوش مصنوعی اصلاً صدا زده نمی‌شود — نه
  // `getWorkspaceAiTenant`، نه `sendChatMessage` (پایین‌تر در این فایل، فقط
  // در شاخه‌ی زیر این `if`)، نه `requireRouteOneAccess`. این پیام سهمیه‌ی
  // درگاه را خرج نمی‌کند و `UsageRecord` نمی‌سازد — عمدی، نه گپی که بعداً
  // کسی «باگ» صدایش کند: پیام از راه `services/session-console` به یک سشن
  // Claude Code ی موجود می‌رود، نه به یک فراخوان مدل تازه.
  if (conversation.consoleStation && conversation.consoleShortId) {
    return handleConsoleBridgeSend(req, conversation, content.trim())
  }

  if (!user.workspaceId) return jsonResponse(chatApiError('no_workspace', 400), 400)
  const link = await getWorkspaceAiTenant(user.workspaceId)
  if (!link) return jsonResponse(chatApiError('ai_not_configured', 503), 503)

  // 🔴 Card ۴۱: re-check the grant on EVERY send, not just at creation —
  // otherwise revoking a member's `StaffAiAccess` row has no effect on a
  // conversation they already opened (verify ی ۳۶'s "old conversation
  // after revoke" gap). Station is the one the conversation was created
  // with (`ChatConversation.model` — `pool` or a named station), never
  // re-derived from this request: route ۱'s station is locked at creation
  // (card ۱۸ (c)'s own rule, unchanged by this card). Card ۶۳: OWNER is
  // now also checked (linux-user gate inside requireRouteOneAccess runs
  // before the OWNER early-return — cross-user route ۱ is rejected even
  // for OWNER, decision ۲۰-پ).
  if (conversation.route === AiRoute.CLAUDE_CODE_OWNER) {
    const access = await requireRouteOneAccess({ id: user.membershipId, role: user.role }, conversation.model)
    if (!access.ok) {
      return jsonResponse(
        chatApiError('route_not_allowed', 403, {
          message: `دسترسی به ایستگاه «${access.station}» برای شما فعال نیست. از مدیر سازمان بخواهید آن را برایتان فعال کند.`,
        }),
        403,
      )
    }
  }

  // Persist the user's turn first, then create the assistant placeholder —
  // its id is what gets sent upstream as `Idempotency-Key` (card's 🔴 rule:
  // create the row FIRST, then send, so a retry of the same send reuses
  // the same key and is never billed twice).
  await db.chatMessage.create({
    data: { conversationId: conversation.id, role: ChatRole.USER, content: content.trim(), status: ChatMessageStatus.DONE },
  })
  const assistantMessage = await db.chatMessage.create({
    data: { conversationId: conversation.id, role: ChatRole.ASSISTANT, content: '', status: ChatMessageStatus.STREAMING },
  })

  const history = await db.chatMessage.findMany({
    where: { conversationId: conversation.id, role: { in: [ChatRole.USER, ChatRole.ASSISTANT] } },
    orderBy: { createdAt: 'asc' },
  })
  const messages = history
    // Excludes the just-created assistant placeholder (empty content,
    // STREAMING) and any prior empty/failed assistant turn — an empty
    // "assistant" turn carries no information for the model anyway.
    .filter((m) => m.id !== assistantMessage.id && m.content.trim().length > 0)
    .map((m) => ({ role: (m.role === ChatRole.USER ? 'user' : 'assistant') as 'user' | 'assistant', content: m.content }))

  const abortController = new AbortController()
  const onReqAbort = () => abortController.abort()
  req.signal?.addEventListener('abort', onReqAbort)

  const upstream = await sendChatMessage(
    { token: link.token, workspaceId: user.workspaceId, subjectRef: user.id },
    {
      idempotencyKey: assistantMessage.id,
      feature: 'smart-org.chat',
      messages,
      // Card 26 guard: `providerSessionId` (claude-runner's `--resume`) is
      // only ever written for route 1 (schema comment on the column) — but
      // sending it verbatim regardless of route would mean a FUTURE bug
      // that writes one for route 3 silently resumes a Claude Code session
      // from an Ollama conversation. Route 1 only, explicitly, closes that
      // off rather than trusting the column's current contents alone.
      providerSessionId:
        conversation.route === AiRoute.CLAUDE_CODE_OWNER ? conversation.providerSessionId ?? undefined : undefined,
      // Card 18 (c): every message sends the conversation's own `model`
      // (route 1's station id, set once at creation and never changed).
      model: conversation.model,
      // Card 26: the conversation's own locked route, forwarded on every
      // send — see `hub-client.ts`'s `sendChatMessage` doc comment.
      route: conversation.route,
      signal: abortController.signal,
    },
  )

  if (!upstream.ok) {
    req.signal?.removeEventListener('abort', onReqAbort)
    await db.chatMessage.update({
      where: { id: assistantMessage.id },
      data: { status: ChatMessageStatus.ERROR, events: { error: upstream.error } as unknown as Prisma.InputJsonValue },
    })
    return jsonResponse(upstream.error, upstream.error.status)
  }

  const [passthrough, parseBranch] = upstream.value.body!.tee()
  const wrapped = toCancelableStream(passthrough, () => abortController.abort())

  // Fire-and-forget: persists the final row once the stream ends, however
  // it ends. Not awaited — the browser-facing response below must return
  // immediately so the stream can start flowing (stream passthrough, not
  // buffering, is the whole point of this route).
  void persistAssistantMessage({
    assistantMessageId: assistantMessage.id,
    conversationId: conversation.id,
    parseStream: parseBranch,
    abortSignal: abortController.signal,
  }).finally(() => req.signal?.removeEventListener('abort', onReqAbort))

  return new Response(wrapped, {
    status: 200,
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
      // Card 18 (d): nginx (and any proxy respecting this header) must not
      // buffer the SSE response — buffering is exactly what turns a live
      // stream back into "answer arrives all at once" on the way to the
      // browser, the same failure mode this whole card exists to fix one
      // layer up (the runner).
      'x-accel-buffering': 'no',
    },
  })
}
