// app/api/chat — list (GET) and create (POST) conversations for the
// logged-in user. Auth gate is `proxy.ts` (Next 16's renamed
// `middleware.ts`) — an unauthenticated request never reaches this file at
// all (401 from the proxy). `currentUser()` is still checked below as
// defence in depth and to get the session's `workspaceId`/`role`, which
// every DB query here is scoped by — never a client-supplied value.
import { NextRequest, NextResponse } from 'next/server'
import { AiRoute, WorkspaceRole } from '@/lib/db'
import { currentUser } from '@/lib/current-user'
import { db } from '@/lib/db'
import { chatApiError } from '@/lib/ai/errors'
import { getWorkspaceAiTenant } from '@/lib/ai/workspace-link'
import { resolveChatRoute } from '@/lib/ai/hub-client'
import { isSelectableStation } from '@/lib/ai/stations'
import { isKnownOllamaModel } from '@/lib/ai/ollama-models'
import { requireRouteOneAccess } from '@/lib/ai/staff-access'

export const dynamic = 'force-dynamic'

export async function GET() {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(chatApiError('not_found', 404), { status: 404 })
  if (!user.workspaceId) {
    return NextResponse.json(chatApiError('no_workspace', 400), { status: 400 })
  }

  const conversations = await db.chatConversation.findMany({
    where: { workspaceId: user.workspaceId, ownerUserId: user.id },
    orderBy: { updatedAt: 'desc' },
    select: { id: true, title: true, route: true, model: true, archivedAt: true, createdAt: true, updatedAt: true },
  })
  return NextResponse.json({ conversations })
}

export async function POST(req: NextRequest) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(chatApiError('not_found', 404), { status: 404 })
  if (!user.workspaceId) {
    return NextResponse.json(chatApiError('no_workspace', 400), { status: 400 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    body = {}
  }
  const title =
    typeof body === 'object' && body !== null && typeof (body as Record<string, unknown>).title === 'string'
      ? ((body as Record<string, unknown>).title as string).trim().slice(0, 200) || null
      : null
  // Card 18: an optional station choice, only meaningful when the resolved
  // route turns out to be CLAUDE_CODE_OWNER (checked below) — ignored
  // otherwise, never read as a workspace/route override.
  const station =
    typeof body === 'object' && body !== null && typeof (body as Record<string, unknown>).station === 'string'
      ? ((body as Record<string, unknown>).station as string).trim()
      : null
  // Card 26: an explicit "use route 3 instead of whatever the gateway would
  // otherwise default to" choice from the new picker entry — `"OLLAMA"` is
  // the only value this build sends; anything else is ignored, never
  // treated as some other route override (that would be a much bigger
  // trust boundary than this card's scope).
  const requestedRouteRaw =
    typeof body === 'object' && body !== null && typeof (body as Record<string, unknown>).route === 'string'
      ? ((body as Record<string, unknown>).route as string).trim()
      : null
  const requestedOllama = requestedRouteRaw === AiRoute.OLLAMA
  const ollamaModel =
    typeof body === 'object' && body !== null && typeof (body as Record<string, unknown>).model === 'string'
      ? ((body as Record<string, unknown>).model as string).trim()
      : null
  // Note: any `workspaceId` the client puts in this body is never read —
  // the workspace is always `user.workspaceId` from the session.

  const link = await getWorkspaceAiTenant(user.workspaceId)
  if (!link) {
    return NextResponse.json(chatApiError('ai_not_configured', 503), { status: 503 })
  }

  if (requestedOllama && (!ollamaModel || !isKnownOllamaModel(ollamaModel))) {
    return NextResponse.json(
      chatApiError('bad_request', 400, { message: `مدل محلی ناشناخته: ${ollamaModel ?? ''}` }),
      { status: 400 },
    )
  }

  const resolved = await resolveChatRoute(
    { token: link.token, workspaceId: user.workspaceId, subjectRef: user.id },
    requestedOllama ? { requestedRoute: AiRoute.OLLAMA } : undefined,
  )
  if (!resolved.ok) {
    return NextResponse.json(resolved.error, { status: resolved.error.status })
  }

  // 🔴 Card 26 "no automatic fallback, in either direction": the owner
  // picked Ollama explicitly, so a resolved route that ISN'T Ollama is
  // never silently accepted as "close enough" — including today, while the
  // gateway doesn't yet read the `route` field at all and always answers
  // with whichever route this subject's grants would give it anyway (see
  // this card's report). Failing closed here is what makes "explicit
  // selection only" actually true rather than a UI label with no teeth.
  if (requestedOllama && resolved.value.route !== AiRoute.OLLAMA) {
    return NextResponse.json(chatApiError('route_not_allowed', 403), { status: 403 })
  }

  // Card 18 (a): station is validated against the configured list and
  // stored as `ChatConversation.model` — route 1 has no other use for this
  // column (see `ChatDto.model`'s doc comment on the gateway side for why
  // that repurposing is safe). Any other route keeps the model
  // `resolveChatRoute` already resolved, unchanged from before this card.
  //
  // 🔴 Card ۳۶ (SMO-M13 transfer): `isSelectableStation` also accepts the
  // reserved `pool` id (card ۱۸'s `isKnownClaudeStation` keeps meaning
  // exactly "a real, named station" for its other callers — never widened
  // here). A non-OWNER's choice is then checked against their own active
  // `StaffAiAccess` grant for THIS EXACT station (card ۱۷'s
  // `assertStationAllowed`, via card ۴۱'s `requireRouteOneAccess`) — a
  // grant for `pool` does not imply a grant for `saeed`, and vice versa, by
  // design (DESIGN.md §۵'s "org-boundary leak" trap: the pool only ever
  // picks a station route ۱ would already give this subject, it never
  // widens WHO may use route ۱ at all). The OWNER is unchanged, exactly as
  // the card specifies — not gated by any grant row, today or after this
  // card.
  //
  // 🔴 Card ۴۱ fix: this check used to be `&& station` — a request that
  // simply omitted `station` skipped the grant check entirely and got
  // route ۱ for free (verify ی ۳۶'s finding). The gate now runs for EVERY
  // non-OWNER subject resolved to `CLAUDE_CODE_OWNER`, station given or
  // not — `requireRouteOneAccess` supplies the same `pool` default the UI
  // already uses when no station is omitted.
  let model = resolved.value.model
  if (resolved.value.route === AiRoute.CLAUDE_CODE_OWNER) {
    if (station && !isSelectableStation(station)) {
      return NextResponse.json(
        chatApiError('bad_request', 400, { message: `ایستگاه ناشناخته: ${station}` }),
        { status: 400 },
      )
    }
    if (user.role !== WorkspaceRole.OWNER) {
      const access = await requireRouteOneAccess({ id: user.membershipId, role: user.role }, station)
      if (!access.ok) {
        return NextResponse.json(
          chatApiError('route_not_allowed', 403, {
            message: `دسترسی به ایستگاه «${access.station}» برای شما فعال نیست. از مدیر سازمان بخواهید آن را برایتان فعال کند.`,
          }),
          { status: 403 },
        )
      }
      model = access.station
    } else if (station) {
      model = station
    }
  }
  // Card 26: the Ollama model the owner picked, stored the same way a
  // station is — `ChatConversation.model` is the one column every route
  // overloads for "which concrete model answered" (schema's own comment).
  if (resolved.value.route === AiRoute.OLLAMA && ollamaModel) {
    model = ollamaModel
  }

  const conversation = await db.chatConversation.create({
    data: {
      workspaceId: user.workspaceId,
      ownerUserId: user.id,
      title,
      route: resolved.value.route,
      model,
    },
  })

  return NextResponse.json(
    {
      id: conversation.id,
      title: conversation.title,
      route: conversation.route,
      model: conversation.model,
      createdAt: conversation.createdAt,
    },
    { status: 201 },
  )
}
