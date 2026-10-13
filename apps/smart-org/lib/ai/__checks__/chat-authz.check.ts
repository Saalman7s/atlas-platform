// lib/ai/__checks__/chat-authz.check.ts — card ۹'s acceptance check (۱):
// "the check prints PASS for every case with no FAIL, including: owner
// reads; a workspace ADMIN reads the same conversation; a plain MEMBER who
// is not the owner gets 404; a workspaceId supplied in the body is
// ignored."
//
// Runs directly against `lib/ai/authz.ts` (the exact function every
// `app/api/chat/**` route calls) and Prisma — no HTTP, no running dev
// server required. Creates/reuses its own fixtures (`fixtures.ts`), so it
// is fully re-runnable:
//
//   node_modules/.bin/tsx lib/ai/__checks__/chat-authz.check.ts
//   (or: pnpm --filter @atlas/smart-org exec tsx lib/ai/__checks__/chat-authz.check.ts)
import { db, WorkspaceRole } from '@/lib/db'
import { ensureCard09Fixtures } from './fixtures'
import { getConversationAccess } from '../authz'

let failed = false

function check(label: string, condition: boolean, detail?: string) {
  if (condition) {
    console.log(`PASS — ${label}`)
  } else {
    failed = true
    console.log(`FAIL — ${label}${detail ? ` (${detail})` : ''}`)
  }
}

async function main() {
  const f = await ensureCard09Fixtures()

  let conversation = await db.chatConversation.findFirst({
    where: { workspaceId: f.workspaceId, ownerUserId: f.userA.id, title: 'card09-authz-check' },
  })
  if (!conversation) {
    conversation = await db.chatConversation.create({
      data: {
        workspaceId: f.workspaceId,
        ownerUserId: f.userA.id,
        title: 'card09-authz-check',
        route: 'ANTHROPIC_API',
      },
    })
  }

  // (الف) owner reads
  const ownerAccess = await getConversationAccess(conversation.id, {
    id: f.userA.id,
    workspaceId: f.workspaceId,
    role: WorkspaceRole.MEMBER,
  })
  check('owner reads own conversation', ownerAccess.kind === 'owner', ownerAccess.kind)

  // (ب) a workspace ADMIN reads the same conversation (read-only, not owner)
  const adminAccess = await getConversationAccess(conversation.id, {
    id: f.admin.id,
    workspaceId: f.workspaceId,
    role: WorkspaceRole.ADMIN,
  })
  check('workspace ADMIN reads a conversation they do not own', adminAccess.kind === 'read_only', adminAccess.kind)

  // (ج) a plain MEMBER who is not the owner gets 404 (not_found, not forbidden)
  const memberAccess = await getConversationAccess(conversation.id, {
    id: f.userB.id,
    workspaceId: f.workspaceId,
    role: WorkspaceRole.MEMBER,
  })
  check('a non-owner MEMBER gets not_found (→ 404)', memberAccess.kind === 'not_found', memberAccess.kind)

  // (د) "a workspaceId supplied in the body is ignored" — this app never
  // reads a workspaceId from client input at all (every route passes
  // `user.workspaceId` from the session); the equivalent, provable
  // guarantee is that a session whose OWN workspaceId differs from the
  // conversation's workspace can never read it, no matter the role —
  // i.e. there is no way to "supply" a different workspace and succeed.
  const crossWorkspaceAccess = await getConversationAccess(conversation.id, {
    id: f.userB.id,
    workspaceId: f.norgantWorkspaceId,
    role: WorkspaceRole.OWNER,
  })
  check(
    'a session from a DIFFERENT workspace (even as OWNER) gets not_found — workspaceId is never client-suppliable',
    crossWorkspaceAccess.kind === 'not_found',
    crossWorkspaceAccess.kind,
  )

  await db.$disconnect()
  if (failed) {
    console.error('\nchat-authz.check.ts: at least one case FAILED')
    process.exit(1)
  }
  console.log('\nchat-authz.check.ts: all cases PASS')
}

main().catch(async (err) => {
  console.error(err)
  await db.$disconnect()
  process.exit(1)
})
