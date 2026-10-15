// app/api/chat/stations — card 18, extended by card 26, filtered per-member
// by card 17. Returns the configured Claude Code stations when (and only
// when) this user's route 1 is actually reachable, PLUS the configured
// Ollama models — `[]`/`[]` for everyone else (not a 404 or 403 — card 10's
// picker reads the shape, no picker entries for an empty list is the whole
// point).
//
// Ollama is NOT gated on `resolveChatRoute()`'s answer the way stations
// are: stations are route 1's OWN options (meaningless unless route 1 is
// what this subject would actually get), while Ollama is an explicit
// ALTERNATIVE offered next to whatever the default route is — card 26's
// "next to the existing station picker" — so it only needs ai-hub to be
// configured for this workspace at all, same bar `ai_not_configured` uses
// everywhere else on this page.
//
// Auth gate is `proxy.ts` (Next 16's renamed `middleware.ts`) — an
// unauthenticated request never reaches this file (401 from the proxy).
import { NextResponse } from 'next/server'
import { AiRoute, WorkspaceRole } from '@/lib/db'
import { currentUser } from '@/lib/current-user'
import { chatApiError } from '@/lib/ai/errors'
import { getWorkspaceAiTenant } from '@/lib/ai/workspace-link'
import { resolveChatRoute } from '@/lib/ai/hub-client'
import { getConfiguredClaudeStations, type ClaudeStation } from '@/lib/ai/stations'
import { getConfiguredOllamaModels } from '@/lib/ai/ollama-models'
import { getActiveStationGrants, POOL_STATION_ID } from '@/lib/ai/staff-access'

export const dynamic = 'force-dynamic'

export async function GET() {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(chatApiError('not_found', 404), { status: 404 })
  if (!user.workspaceId) {
    return NextResponse.json(chatApiError('no_workspace', 400), { status: 400 })
  }

  const link = await getWorkspaceAiTenant(user.workspaceId)
  if (!link) {
    // ai-hub isn't configured for this workspace at all — no picker, same
    // as "default route isn't route 1". Never a 503 here: an empty list is
    // a perfectly normal answer for this endpoint, not an error state.
    return NextResponse.json({ stations: [], ollamaModels: [] })
  }

  const ollamaModels = getConfiguredOllamaModels()

  // Card 17 (a): a non-owner (ADMIN/MANAGER/MEMBER/VIEWER) only ever sees
  // the stations Saeed explicitly granted them in the panel
  // (`StaffAiAccess.revokedAt IS NULL`) — the workspace `OWNER`'s own
  // picker is unchanged below (today's behaviour: every configured
  // station, gated only on `resolveChatRoute()`). Deliberately NOT a
  // live gateway probe here: the grant itself is this list's source of
  // truth, independent of whether card ۳۳'s `AI_HUB_HOME_TENANT_IDS` env
  // step has landed on the gateway yet — that gap is surfaced to Saeed in
  // the assignment dialog (`ai-access-dialog.tsx`), not by silently
  // hiding an assigned station here.
  if (user.role !== WorkspaceRole.OWNER) {
    if (!user.membershipId) return NextResponse.json({ stations: [], ollamaModels })

    const grantedStations = await getActiveStationGrants(user.membershipId)
    const stations: ClaudeStation[] = getConfiguredClaudeStations().filter((s) =>
      grantedStations.includes(s.id),
    )
    if (grantedStations.includes(POOL_STATION_ID)) {
      // The pool's whole point is that the real station it picks is never
      // named in this user's UI — a generic entry, not one of the real ids.
      stations.push({ id: POOL_STATION_ID, label: 'استخر ایستگاه‌ها' })
    }
    return NextResponse.json({ stations, ollamaModels })
  }

  const resolved = await resolveChatRoute({ token: link.token, workspaceId: user.workspaceId, subjectRef: user.id })
  if (!resolved.ok) {
    return NextResponse.json({ stations: [], ollamaModels })
  }

  if (resolved.value.route !== AiRoute.CLAUDE_CODE_OWNER) {
    return NextResponse.json({ stations: [], ollamaModels })
  }

  return NextResponse.json({ stations: getConfiguredClaudeStations(), ollamaModels })
}
