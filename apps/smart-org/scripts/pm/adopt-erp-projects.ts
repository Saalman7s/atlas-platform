/**
 * scripts/pm/adopt-erp-projects.ts — پروژه‌های ERP که atlas_workspace_id ندارند
 * را به یک workspace متصل می‌کند (SMO-M60 کارت ۱۶).
 *
 * Usage:
 *   cd apps/smart-org
 *   set -a; . ./.env.local; set +a
 *   node_modules/.bin/tsx scripts/pm/adopt-erp-projects.ts \
 *     --workspace <slug> [--dry-run] [--all | --name <PROJ-…>]
 *     [--i-know-this-is-prod]   # لازم وقتی baseUrl حاوی erp.aatilis.ir است
 *
 * مثال:
 *   --workspace aatilis --dry-run --all          # فهرست بدون تغییر
 *   --workspace aatilis --all                    # همه را adopt کن
 *   --workspace aatilis --name PROJ-0001         # یک پروژه‌ی خاص
 */
import Module from 'node:module'

// server-only stub — مثل provision-erp-users.ts
const M = Module as unknown as { _resolveFilename: (req: string, ...rest: unknown[]) => string }
const resolve = M._resolveFilename
M._resolveFilename = (req, ...rest) =>
  resolve(req === 'server-only' ? 'next/dist/compiled/server-only/empty.js' : req, ...rest)

const PROD_HOST_MARKER = 'erp.aatilis.ir'

function parseArgs(argv: string[]) {
  const out = {
    workspace: '',
    dryRun: false,
    all: false,
    names: [] as string[],
    iKnowThisIsProd: false,
  }
  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
      case '--workspace':
        out.workspace = argv[++i] ?? ''
        break
      case '--dry-run':
        out.dryRun = true
        break
      case '--all':
        out.all = true
        break
      case '--name':
        out.names.push(argv[++i] ?? '')
        break
      case '--i-know-this-is-prod':
        out.iKnowThisIsProd = true
        break
      default:
        throw new Error(`آرگومان ناشناخته: ${argv[i]}`)
    }
  }
  return out
}

async function main() {
  const args = parseArgs(process.argv.slice(2))

  if (!args.workspace) throw new Error('--workspace <slug> الزامی است')
  if (!args.all && args.names.length === 0) throw new Error('--all یا --name <PROJ-…> الزامی است')
  if (args.all && args.names.length > 0) throw new Error('--all و --name با هم نمی‌آیند')

  const { db } = await import('@/lib/db')
  const { getErpSite } = await import('@/lib/pm/erp-site')
  const { decryptTenantToken } = await import('@/lib/ai/crypto')
  const { createErpClient } = await import('@atlas/erpnext')

  const ws = await db.workspace.findUnique({ where: { slug: args.workspace }, select: { id: true } })
  if (!ws) throw new Error(`workspace ${args.workspace} نیست`)

  const link = await db.erpSiteLink.findUnique({ where: { workspaceId: ws.id } })
  if (!link) throw new Error('ErpSiteLink برای این workspace نیست')

  // گارد production
  const isProd =
    link.baseUrl.includes(PROD_HOST_MARKER) || (link.hostHeader ?? '').includes(PROD_HOST_MARKER)
  if (isProd && !args.iKnowThisIsProd) {
    throw new Error(
      `هدف روی ${PROD_HOST_MARKER} (production) است؛ بی --i-know-this-is-prod اجرا نمی‌شود.`,
    )
  }

  // provisioner client (admin — می‌تواند atlas_workspace_id بنویسد)
  const provisionerSecret = decryptTenantToken(link.provisionerSecretEnc)
  const client = createErpClient({
    baseUrl: link.baseUrl,
    host: link.hostHeader ?? undefined,
    auth: { apiKey: link.provisionerKey, apiSecret: provisionerSecret },
  })

  type RawProject = { name: string; project_name: string; atlas_workspace_id?: string | null }

  let candidates: RawProject[]

  if (args.all) {
    // پروژه‌هایی که atlas_workspace_id ندارند (یا خالی است)
    candidates = await client.getList<RawProject>('Project', {
      fields: ['name', 'project_name', 'atlas_workspace_id'],
      filters: [['atlas_workspace_id', 'is', 'not set']],
      limit: 1000,
    })
  } else {
    candidates = []
    for (const name of args.names) {
      try {
        const doc = await client.getDoc<RawProject>('Project', name)
        if (doc.atlas_workspace_id) {
          console.log(`skip ${name} — atlas_workspace_id already set: ${doc.atlas_workspace_id}`)
        } else {
          candidates.push(doc)
        }
      } catch (e) {
        console.error(`${name} ERROR ${e instanceof Error ? e.message : String(e)}`)
      }
    }
  }

  let changes = 0
  let skipped = 0
  for (const p of candidates) {
    if (p.atlas_workspace_id) {
      console.log(`skip ${p.name} (${p.project_name}) — already has workspace ${p.atlas_workspace_id}`)
      skipped++
      continue
    }
    console.log(`adopt ${p.name} (${p.project_name})${args.dryRun ? ' [dry-run]' : ''}`)
    if (!args.dryRun) {
      await client.update('Project', p.name, { atlas_workspace_id: ws.id })
    }
    changes++
  }

  console.log(
    `${changes} changes, ${skipped} skipped${args.dryRun ? ' (dry-run)' : ''}`,
  )

  await db.$disconnect()
  if (!args.dryRun && changes === 0 && candidates.length === 0) {
    console.log('0 changes — همه‌ی پروژه‌ها از قبل workspace دارند')
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
