/**
 * scripts/pm/seed-dev-projects.ts — داده‌ی نمونه‌ی واقعی برای ERP ی dev (SMO-M59).
 *
 * سایت dev پس از تست‌های کارت ۱۰ خالی ماند ⇒ صفحه‌ی «پروژه‌ها» روی 3019 خالی بود.
 * این اسکریپت چند پروژه‌ی واقعی آتیلیس (از کارتابل PMO) با تسک‌های سه‌فیلدی
 * (عدد هدف + مهلت + خروجی) می‌سازد، با کلید **کاربر مالک** (نه provisioner) تا
 * `owner` در ERP همان آدم باشد. idempotent: پروژه/تسک هم‌نام دوباره ساخته نمی‌شود.
 * روی production اجرا نمی‌شود.
 *
 *   cd apps/smart-org
 *   set -a; . ./.env.local; set +a   # SMART_ORG_DATABASE_URL، SMART_ORG_AI_TOKEN_ENC_KEY
 *   node_modules/.bin/tsx scripts/pm/seed-dev-projects.ts --workspace aatilis [--dry-run]
 */
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/smart-org-client'
import { createErpClient } from '@atlas/erpnext'
import { decryptTenantToken } from '../../lib/ai/crypto'

const args = process.argv.slice(2)
const wsSlug = args[args.indexOf('--workspace') + 1]
const dryRun = args.includes('--dry-run')
if (!args.includes('--workspace') || !wsSlug) {
  console.error('خطا: --workspace <slug> الزامی است')
  process.exit(1)
}

type SeedTask = {
  subject: string
  status: 'Open' | 'Working' | 'Completed'
  days: number // مهلت = امروز + days
  target: string
  output: string
  code: string
  unit: string
}
type SeedProject = { name: string; days: number; tasks: SeedTask[] }

const SEED: SeedProject[] = [
  {
    name: 'مدیریت پروژه با ERPNext',
    days: 14,
    tasks: [
      { subject: 'ERP روی production (erp.aatilis.ir)', status: 'Working', days: 3, target: '۱ سایت prod وصل', output: 'پروژه‌ی واقعی روی smart.aatilis.ir', code: 'SMO-M59', unit: 'TECH' },
      { subject: 'اعلان «مهلت نزدیک» با systemd', status: 'Open', days: 10, target: '۱ یونیت', output: 'اعلان ۲۴ ساعت پیش از مهلت', code: 'SMO-M59', unit: 'TECH' },
      { subject: 'تب «اعضا» ی پروژه', status: 'Open', days: 12, target: '۱ تب', output: 'افزودن/حذف Project User', code: 'SMO-M59', unit: 'TECH' },
      { subject: 'تست مرورگر جریان پروژه', status: 'Completed', days: -1, target: '۱ جریان سبز', output: 'pm.json سبز', code: 'SMO-M42', unit: 'TECH' },
    ],
  },
  {
    name: 'وکیل‌یار — دستیار هوشمند',
    days: 21,
    tasks: [
      { subject: 'میکروفون کادر نوشتن', status: 'Completed', days: -1, target: '۱ دکمه', output: 'میکروفون کنار دکمه‌ی ارسال', code: 'VKL-M11', unit: 'TECH' },
      { subject: 'گفت‌وگوهای ذخیره‌شده', status: 'Working', days: 7, target: '۱ فهرست', output: 'بازگشت به گفت‌وگوی قبلی', code: 'VKL-M11', unit: 'TECH' },
    ],
  },
  {
    name: 'اعتبار — احراز هویت',
    days: 30,
    tasks: [
      { subject: 'تأیید هویت با سرویس بیرونی', status: 'Open', days: 15, target: '۱ ارائه‌دهنده', output: 'وضعیت «تأییدشده» روی پروفایل', code: 'ETB', unit: 'TECH' },
    ],
  },
  {
    name: 'فروش و پیگیری مشتری‌ها',
    days: 30,
    tasks: [
      { subject: 'پیگیری پیش‌فاکتورهای باز', status: 'Open', days: 2, target: '۵ تماس', output: 'وضعیت هر پیش‌فاکتور در CRM', code: 'SALES', unit: 'SALES' },
      { subject: 'پیام معرفی سازمان هوشمند', status: 'Open', days: 5, target: '۱ متن', output: 'متن تأییدشده برای کانال‌ها', code: 'MKT', unit: 'MARKETING' },
    ],
  },
]

const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)

async function main() {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.SMART_ORG_DATABASE_URL! }) })
  try {
    const ws = await db.workspace.findUnique({ where: { slug: wsSlug }, select: { id: true } })
    if (!ws) throw new Error(`workspace ${wsSlug} نیست`)
    const site = await db.erpSiteLink.findUnique({ where: { workspaceId: ws.id } })
    if (!site) throw new Error('ErpSiteLink نیست')
    if (site.baseUrl.includes('erp.aatilis.ir')) throw new Error('این اسکریپت فقط برای dev است')

    const owner = await db.membership.findFirst({
      where: { workspaceId: ws.id, role: 'OWNER', isActive: true, erpUserLink: { revokedAt: null } },
      orderBy: { joinedAt: 'asc' },
      include: { erpUserLink: true },
    })
    if (!owner?.erpUserLink) throw new Error('مالک فعال با ErpUserLink نیست')
    const client = createErpClient({
      baseUrl: site.baseUrl,
      host: site.hostHeader ?? undefined,
      auth: { apiKey: owner.erpUserLink.apiKey, apiSecret: decryptTenantToken(owner.erpUserLink.apiSecretEnc) },
    })
    const company = (await client.getList<{ name: string }>('Company', { fields: ['name'], limit: 1 }))[0]?.name

    let made = 0
    for (const p of SEED) {
      const found = await client.getList<{ name: string }>('Project', {
        fields: ['name'],
        filters: [['project_name', '=', p.name], ['atlas_workspace_id', '=', ws.id]],
        limit: 1,
      })
      let projectId = found[0]?.name
      if (!projectId) {
        made++
        console.log(`create Project ${p.name}`)
        if (!dryRun) {
          const doc = await client.insert<{ name: string }>('Project', {
            project_name: p.name, company, status: 'Open', atlas_workspace_id: ws.id,
            expected_start_date: iso(-7), expected_end_date: iso(p.days),
          })
          projectId = doc.name
        }
      }
      for (const t of p.tasks) {
        if (projectId) {
          const has = await client.getList<{ name: string }>('Task', {
            fields: ['name'], filters: [['project', '=', projectId], ['subject', '=', t.subject]], limit: 1,
          })
          if (has.length) continue
        }
        made++
        console.log(`  create Task ${t.subject}`)
        if (dryRun || !projectId) continue
        await client.insert('Task', {
          subject: t.subject, project: projectId, status: t.status, priority: 'Medium',
          exp_start_date: iso(Math.min(t.days, 0) - 3), exp_end_date: iso(t.days),
          ...(t.status === 'Completed' ? { completed_on: iso(t.days), progress: 100 } : {}),
          atlas_target_value: t.target, atlas_expected_output: t.output,
          atlas_session_code: t.code, atlas_unit: t.unit,
        })
      }
    }
    console.log(`${made} changes${dryRun ? ' (dry-run)' : ''}`)
  } finally {
    await db.$disconnect()
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
