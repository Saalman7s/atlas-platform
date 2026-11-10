/**
 * scripts/pm/link-erp-site.ts — link (upsert) an ErpSiteLink for a workspace.
 *
 * Reads credentials from env:
 *   ERPNEXT_DEV_BASE_URL           — base URL of the ERPNext site
 *   ERPNEXT_PROVISIONER_KEY        — provisioner API key (public)
 *   ERPNEXT_PROVISIONER_SECRET     — provisioner API secret (encrypted before storage)
 *   ERPNEXT_WEBHOOK_SECRET         — HMAC secret for webhooks (optional; generated if absent)
 *   SMART_ORG_DATABASE_URL         — PostgreSQL connection string
 *   SMART_ORG_AI_TOKEN_ENC_KEY     — encryption key (same as lib/ai/crypto.ts)
 *
 * Usage:
 *   cd apps/smart-org
 *   node_modules/.bin/tsx scripts/pm/link-erp-site.ts --workspace aatilis
 *
 * اجرا از root مخزن:
 *   cd /home/saeed/projects/atlas-platform/apps/smart-org
 *   node_modules/.bin/tsx scripts/pm/link-erp-site.ts --workspace aatilis
 */
import { randomBytes } from 'node:crypto'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/smart-org-client'
import { encryptTenantToken } from '../../lib/ai/crypto'

// ── CLI args ────────────────────────────────────────────────────────────────
const args = process.argv.slice(2)
const workspaceIdx = args.indexOf('--workspace')
if (workspaceIdx === -1 || !args[workspaceIdx + 1]) {
  console.error('خطا: --workspace <slug> الزامی است')
  process.exit(1)
}
const workspaceSlug = args[workspaceIdx + 1]

// ── env validation ──────────────────────────────────────────────────────────
const baseUrl = process.env.ERPNEXT_DEV_BASE_URL
const provisionerKey = process.env.ERPNEXT_PROVISIONER_KEY
const provisionerSecret = process.env.ERPNEXT_PROVISIONER_SECRET
const dbUrl = process.env.SMART_ORG_DATABASE_URL

if (!baseUrl || !provisionerKey || !provisionerSecret || !dbUrl) {
  console.error(
    'خطا: ERPNEXT_DEV_BASE_URL، ERPNEXT_PROVISIONER_KEY، ERPNEXT_PROVISIONER_SECRET و SMART_ORG_DATABASE_URL همه الزامی‌اند',
  )
  process.exit(1)
}

// هدر Host اگر URL شامل پورت باشد (مثل http://192.168.2.9:8085)
// ERPNext multi-site به X-Frappe-Site-Name نیاز دارد — اگر hostHeader تنظیم نشود
// کلاینت بدون هدر Host/X-Frappe-Site-Name متصل می‌شود (سازگار با single-site dev).
// در صورت نیاز می‌توان با --host از CLI مشخص کرد.
const hostHeaderIdx = args.indexOf('--host')
const hostHeader = hostHeaderIdx !== -1 ? args[hostHeaderIdx + 1] : undefined

// webhookSecret: از env یا تولید تصادفی ۴۸ بایتی
let webhookSecret = process.env.ERPNEXT_WEBHOOK_SECRET
if (!webhookSecret) {
  webhookSecret = randomBytes(48).toString('hex')
  console.log('[link-erp-site] ERPNEXT_WEBHOOK_SECRET تنظیم نشده — یک secret تصادفی تولید شد.')
  console.log('  برای استفاده در webhook ERPNext، این مقدار را ذخیره کنید:')
  console.log(`  ERPNEXT_WEBHOOK_SECRET=${webhookSecret}`)
}

// ── Prisma client ───────────────────────────────────────────────────────────
const adapter = new PrismaPg({ connectionString: dbUrl })
const db = new PrismaClient({ adapter })

async function main() {
  // یافتن workspace با slug
  const workspace = await db.workspace.findUnique({
    where: { slug: workspaceSlug },
    select: { id: true, name: true, slug: true },
  })
  if (!workspace) {
    console.error(`خطا: workspace با slug "${workspaceSlug}" یافت نشد`)
    process.exit(1)
  }

  // این متغیرها در گارد بالا از undefined خارج شده‌اند؛ cast برای TypeScript لازم است
  // چون type narrowing روی module-level const در closure اعمال نمی‌شود.
  const resolvedBaseUrl = baseUrl as string
  const resolvedKey = provisionerKey as string
  const resolvedSecret = provisionerSecret as string
  const resolvedWebhookSecret = webhookSecret as string

  const provisionerSecretEnc = encryptTenantToken(resolvedSecret)
  const webhookSecretEnc = encryptTenantToken(resolvedWebhookSecret)

  const link = await db.erpSiteLink.upsert({
    where: { workspaceId: workspace.id },
    update: {
      baseUrl: resolvedBaseUrl,
      hostHeader: hostHeader ?? null,
      provisionerKey: resolvedKey,
      provisionerSecretEnc,
      webhookSecretEnc,
    },
    create: {
      workspaceId: workspace.id,
      baseUrl: resolvedBaseUrl,
      hostHeader: hostHeader ?? null,
      provisionerKey: resolvedKey,
      provisionerSecretEnc,
      webhookSecretEnc,
    },
  })

  console.log(`\nErpSiteLink upsert شد:`)
  console.log(`  id:          ${link.id}`)
  console.log(`  workspace:   ${workspace.name} (${workspace.slug})`)
  console.log(`  baseUrl:     ${link.baseUrl}`)
  if (link.hostHeader) console.log(`  hostHeader:  ${link.hostHeader}`)
  console.log(`  createdAt:   ${link.createdAt.toISOString()}`)
  console.log(`  updatedAt:   ${link.updatedAt.toISOString()}`)
  console.log('\nتمام شد.')
}

main()
  .catch((err) => {
    console.error('خطا:', err)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
