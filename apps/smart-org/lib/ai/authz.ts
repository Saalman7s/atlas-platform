// lib/ai/authz.ts — چ‌ت۲'s read rule (`CHAT_GATEWAY_PLAN.md` §۲, enforced
// here per this card's 🔴 "in the API and not only in the UI" rule), plus
// this card's own read/write split (see the doc comment below `ConversationAccess`).
//
// Every lookup filters on `workspaceId` taken from the caller's OWN
// argument (which route handlers always pass from the session, never from
// a request body or query string) — there is no code path here that
// accepts a workspace id from anywhere else, which is how "a workspaceId
// supplied in the body is ignored" is satisfied: the body's value is never
// read in the first place, not merely overridden.
import { db, WorkspaceRole, type ChatConversation } from '@/lib/db'

export interface AuthzUser {
  id: string
  workspaceId?: string
  role?: WorkspaceRole
}

export type ConversationAccess =
  | { kind: 'not_found' }
  /** The conversation's own owner — full read/write. */
  | { kind: 'owner'; conversation: ChatConversation }
  /**
   * A workspace `OWNER`/`ADMIN` who is NOT this conversation's owner —
   * چ‌ت۲ grants them read access to the content, but this card does not
   * extend that to sending messages on someone else's behalf (the plan
   * only asks for "who can see a conversation", not "who can drive it");
   * `app/api/chat/[id]/messages/route.ts` turns this into 403 `read_only`,
   * never 404 — a 404 here would be a lie, since this same role already
   * sees the conversation's content via `GET /api/chat/[id]`.
   */
  | { kind: 'read_only'; conversation: ChatConversation }

export async function getConversationAccess(
  conversationId: string,
  user: AuthzUser,
): Promise<ConversationAccess> {
  if (!user.workspaceId) return { kind: 'not_found' }

  const conversation = await db.chatConversation.findFirst({
    where: { id: conversationId, workspaceId: user.workspaceId },
  })
  if (!conversation) return { kind: 'not_found' }

  if (conversation.ownerUserId === user.id) {
    return { kind: 'owner', conversation }
  }

  if (user.role === WorkspaceRole.OWNER || user.role === WorkspaceRole.ADMIN) {
    return { kind: 'read_only', conversation }
  }

  // A plain MEMBER/MANAGER/VIEWER who isn't the owner: 404, not 403 — a 403
  // would confirm the conversation exists (card's explicit 🔴 rule).
  return { kind: 'not_found' }
}
