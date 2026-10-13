// app/api/chat — list (GET) and create (POST) conversations for the
// logged-in user. Auth gate is `proxy.ts` (Next 16's renamed
// `middleware.ts`) — an unauthenticated request never reaches this file at
// all (401 from the proxy). `currentUser()` is still checked below as
// defence in depth and to get the session's `workspaceId`/`role`, which
// every DB query here is scoped by — never a client-supplied value.
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { db } from '@/lib/db'
import { chatApiError } from '@/lib/ai/errors'
import { getWorkspaceAiTenant } from '@/lib/ai/workspace-link'
import { resolveChatRoute } from '@/lib/ai/hub-client'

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
  // Note: any `workspaceId` the client puts in this body is never read —
  // the workspace is always `user.workspaceId` from the session.

  const link = await getWorkspaceAiTenant(user.workspaceId)
  if (!link) {
    return NextResponse.json(chatApiError('ai_not_configured', 503), { status: 503 })
  }

  const resolved = await resolveChatRoute({
    token: link.token,
    workspaceId: user.workspaceId,
    subjectRef: user.id,
  })
  if (!resolved.ok) {
    return NextResponse.json(resolved.error, { status: resolved.error.status })
  }

  const conversation = await db.chatConversation.create({
    data: {
      workspaceId: user.workspaceId,
      ownerUserId: user.id,
      title,
      route: resolved.value.route,
      model: resolved.value.model,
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
