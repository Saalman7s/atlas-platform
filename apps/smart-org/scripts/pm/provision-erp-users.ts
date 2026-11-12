/**
 * scripts/pm/provision-erp-users.ts — CLI ی همان `POST /api/pm/provision {all:true}` (SMO-M59).
 *
 * برای هر Membership ی فعال (بجز VIEWER) ی یک workspace کاربر ERPNext + کلید می‌سازد؛
 * idempotent (عضو تأمین‌شده ⇒ `already_active`). لازم برای prod که سشن مرورگر ادمین ندارد.
 *
 *   cd apps/smart-org
 *   # env: SMART_ORG_DATABASE_URL، SMART_ORG_AI_TOKEN_ENC_KEY (همان env ی پنل)
 *   node_modules/.bin/tsx scripts/pm/provision-erp-users.ts --workspace aatilis
 */
import Module from 'node:module'

// `lib/pm/*` با `import 'server-only'` شروع می‌شود که بیرون Next نصب نیست ⇒ همان
// ماژول خالی ی خود Next (`next/dist/compiled/server-only/empty.js`) جایش می‌نشیند.
const M = Module as unknown as { _resolveFilename: (req: string, ...rest: unknown[]) => string }
const resolve = M._resolveFilename
M._resolveFilename = (req, ...rest) =>
  resolve(req === 'server-only' ? 'next/dist/compiled/server-only/empty.js' : req, ...rest)

async function main() {
  const { db, WorkspaceRole } = await import('@/lib/db')
  const { provisionMembership } = await import('@/lib/pm/provision-user')
  const args = process.argv.slice(2)
  const slug = args[args.indexOf('--workspace') + 1]
  if (!args.includes('--workspace') || !slug) throw new Error('--workspace <slug> الزامی است')

  const ws = await db.workspace.findUnique({ where: { slug }, select: { id: true } })
  if (!ws) throw new Error(`workspace ${slug} نیست`)
  const members = await db.membership.findMany({
    where: { workspaceId: ws.id, isActive: true, role: { not: WorkspaceRole.VIEWER } },
    select: { id: true, role: true },
  })
  const counts: Record<string, number> = {}
  let errors = 0
  for (const m of members) {
    try {
      const r = await provisionMembership(m.id)
      counts[r] = (counts[r] ?? 0) + 1
      console.log(`${m.id} ${m.role} ${r}`)
    } catch (e) {
      errors++
      console.log(`${m.id} ${m.role} ERROR ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  console.log(JSON.stringify({ ...counts, errors }))
  await db.$disconnect()
  if (errors) process.exit(1)
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
