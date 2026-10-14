// app/api/chat/stations — card 18. Returns the configured Claude Code
// stations when (and only when) this user's route 1 is actually reachable;
// `[]` for everyone else (not a 404 or 403 — card 10's picker reads the
// shape, no station picker for an empty list is the whole point).
//
// Auth gate is `proxy.ts` (Next 16's renamed `middleware.ts`) — an
// unauthenticated request never reaches this file (401 from the proxy).
import { NextResponse } from 'next/server'
import { AiRoute } from '@/lib/db'
import { currentUser } from '@/lib/current-user'
import { chatApiError } from '@/lib/ai/errors'
import { getWorkspaceAiTenant } from '@/lib/ai/workspace-link'
import { resolveChatRoute } from '@/lib/ai/hub-client'
import { getConfiguredClaudeStations } from '@/lib/ai/stations'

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
    return NextResponse.json({ stations: [] })
  }

  const resolved = await resolveChatRoute({ token: link.token, workspaceId: user.workspaceId, subjectRef: user.id })
  if (!resolved.ok) {
    return NextResponse.json({ stations: [] })
  }

  if (resolved.value.route !== AiRoute.CLAUDE_CODE_OWNER) {
    return NextResponse.json({ stations: [] })
  }

  return NextResponse.json({ stations: getConfiguredClaudeStations() })
}
