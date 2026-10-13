// lib/ai/__checks__/fixtures.ts — idempotent fixture creation for card ۹'s
// own acceptance tests. Re-runnable: every row is an upsert keyed on a
// `card09-*` slug/mobile, so running this twice is a no-op the second time.
//
// Creates THREE smart-org workspaces, each linked (via `WorkspaceAiTenantLink`)
// to one of the three `aip_db` Tenants `gateway-fixtures.sql` sets up:
//   card09-workspace          → card09-test-tenant    (has a default grant — normal flow)
//   card09-workspace-norgant  → card09-norgant-tenant  (NO grant          — 403 route_not_allowed)
//   card09-workspace-quota0   → card09-quota0-tenant   (grant + 0 quota   — 402 quota_exceeded)
//
// `card09-workspace` gets three users: A (MEMBER, owns the test conversation),
// B (MEMBER, must get 404 reading A's conversation), ADMIN (workspace ADMIN,
// must get 200 reading A's conversation). The other two workspaces each get
// one throwaway OWNER user, only used to force 402/403 end-to-end through
// `POST /api/chat`.
//
// Run directly: `node_modules/.bin/tsx lib/ai/__checks__/fixtures.ts`
import bcrypt from 'bcryptjs'
import { db, WorkspaceRole } from '@/lib/db'
import { encryptTenantToken } from '../crypto'

const PASSWORD = 'atlas1234'

async function upsertUser(mobile: string, fullName: string) {
  const passwordHash = await bcrypt.hash(PASSWORD, 10)
  return db.user.upsert({
    where: { mobile },
    update: {},
    create: { mobile, fullName, passwordHash, isActive: true },
  })
}

async function upsertWorkspace(slug: string, name: string) {
  return db.workspace.upsert({ where: { slug }, update: {}, create: { slug, name } })
}

async function upsertMembership(userId: string, workspaceId: string, role: WorkspaceRole) {
  return db.membership.upsert({
    where: { userId_workspaceId: { userId, workspaceId } },
    update: { role },
    create: { userId, workspaceId, role },
  })
}

async function upsertLink(workspaceId: string, aiTenantId: string, rawToken: string) {
  const apiTokenEnc = encryptTenantToken(rawToken)
  return db.workspaceAiTenantLink.upsert({
    where: { workspaceId },
    update: { aiTenantId, apiTokenEnc },
    create: { workspaceId, aiTenantId, apiTokenEnc },
  })
}

export interface Card09Fixtures {
  workspaceId: string
  userA: { id: string; mobile: string }
  userB: { id: string; mobile: string }
  admin: { id: string; mobile: string }
  norgantWorkspaceId: string
  norgantUserMobile: string
  quota0WorkspaceId: string
  quota0UserMobile: string
}

export async function ensureCard09Fixtures(): Promise<Card09Fixtures> {
  const workspace = await upsertWorkspace('card09-workspace', 'Card09 Test Workspace')
  const userA = await upsertUser('09120090001', 'کارت ۰۹ — کاربر A (مالک)')
  const userB = await upsertUser('09120090002', 'کارت ۰۹ — کاربر B (عضو دیگر)')
  const admin = await upsertUser('09120090003', 'کارت ۰۹ — مدیر محیط کاری')

  await upsertMembership(userA.id, workspace.id, WorkspaceRole.MEMBER)
  await upsertMembership(userB.id, workspace.id, WorkspaceRole.MEMBER)
  await upsertMembership(admin.id, workspace.id, WorkspaceRole.ADMIN)
  await upsertLink(workspace.id, 'card09-test-tenant', 'card09-test-token')

  const norgantWorkspace = await upsertWorkspace('card09-workspace-norgant', 'Card09 No-Grant Workspace')
  const norgantUser = await upsertUser('09120090004', 'کارت ۰۹ — کاربر بی‌grant')
  await upsertMembership(norgantUser.id, norgantWorkspace.id, WorkspaceRole.OWNER)
  await upsertLink(norgantWorkspace.id, 'card09-norgant-tenant', 'card09-norgant-token')

  const quota0Workspace = await upsertWorkspace('card09-workspace-quota0', 'Card09 Zero-Quota Workspace')
  const quota0User = await upsertUser('09120090005', 'کارت ۰۹ — کاربر بی‌سهمیه')
  await upsertMembership(quota0User.id, quota0Workspace.id, WorkspaceRole.OWNER)
  await upsertLink(quota0Workspace.id, 'card09-quota0-tenant', 'card09-quota0-token')

  return {
    workspaceId: workspace.id,
    userA: { id: userA.id, mobile: userA.mobile },
    userB: { id: userB.id, mobile: userB.mobile },
    admin: { id: admin.id, mobile: admin.mobile },
    norgantWorkspaceId: norgantWorkspace.id,
    norgantUserMobile: norgantUser.mobile,
    quota0WorkspaceId: quota0Workspace.id,
    quota0UserMobile: quota0User.mobile,
  }
}

if (require.main === module) {
  ensureCard09Fixtures()
    .then((f) => {
      console.log(JSON.stringify(f, null, 2))
      return db.$disconnect()
    })
    .catch(async (err) => {
      console.error(err)
      await db.$disconnect()
      process.exit(1)
    })
}
