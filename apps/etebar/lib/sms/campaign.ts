// lib/sms/campaign.ts
//
// Chunked send engine for SMS campaigns (ETB-M28 DESIGN_SUMMARY.md §۵) — the repo's existing
// answer to "long job, no queue" (`bullmq` is not installed in etebar and is not needed here):
// a page of `CAMPAIGN_PAGE_SIZE`, counters on the parent row, and a guard so two concurrent
// `/next` calls on the same campaign cannot double-process. Copied from
// `apps/etebar/lib/shares/identity-batch.ts`'s `processNextBatchStep` — differs by sending SMS
// instead of doing identity lookups, and by writing one `SmsCampaignRecipient` row per recipient
// (created up front at campaign creation) instead of recomputing "already touched" from a
// side-table each page.
//
// The lock below is in-process (`Set`), exactly like `identity-batch.ts`'s `runningBatches` —
// etebar runs on a single on-prem container, so an in-process guard is enough; see the identical
// comment there.
import { db, type SmsCampaign } from '@/lib/db'
import { resolveSmsProvider, resolveTemplateId } from './resolve'

export const CAMPAIGN_PAGE_SIZE = 10

// TODO(ETB-M28-Q3): hard cap on recipients per campaign (DESIGN_SUMMARY.md §۷ Q3, decided
// tech01 2026-11-25). A selection larger than this is rejected at creation with a 400 naming the
// count — never silently truncated.
export const MAX_CAMPAIGN_RECIPIENTS = 2000

const TEHRAN_TIME_ZONE = 'Asia/Tehran'

// TODO(ETB-M28-Q4): quiet hours (DESIGN_SUMMARY.md §۷ Q4, decided tech01 2026-11-25) — sends are
// allowed 08:00–21:00 Tehran time; `/next` honours this unless the request body carries
// `overrideWindow: true`.
export function isWithinSendWindow(now: Date = new Date()): boolean {
  const formatted = new Intl.DateTimeFormat('en-US', {
    timeZone: TEHRAN_TIME_ZONE,
    hour: 'numeric',
    hour12: false,
  }).format(now)
  // Some runtimes format midnight as "24" rather than "0" — normalize before comparing.
  const hour = Number(formatted) % 24
  return hour >= 8 && hour < 21
}

export interface CampaignStepResult {
  done: boolean
  processed: number
  campaign: Pick<SmsCampaign, 'id' | 'status' | 'total' | 'sent' | 'failed' | 'skipped'>
}

/** دو فراخوانی هم‌زمان `next` برای یک کمپین (دابل‌کلیک، دو تب) را به یکی تحویل می‌دهد. */
const runningCampaigns = new Set<string>()

/** هر شکل معقول شناسهٔ پیام پروایدر را بیرون می‌کشد؛ هیچ‌وقت throw نمی‌کند. */
function extractProviderMessageId(data: unknown): string | null {
  if (data && typeof data === 'object' && 'messageId' in data) {
    const id = (data as { messageId?: unknown }).messageId
    return id != null ? String(id) : null
  }
  if (typeof data === 'string' && data) return data
  return null
}

export async function processNextCampaignStep(
  campaignId: string,
  opts: { overrideWindow?: boolean } = {},
): Promise<CampaignStepResult | null> {
  if (runningCampaigns.has(campaignId)) return null
  runningCampaigns.add(campaignId)
  try {
    return await processNextCampaignStepUnlocked(campaignId, opts)
  } finally {
    runningCampaigns.delete(campaignId)
  }
}

function toCounters(c: SmsCampaign): CampaignStepResult['campaign'] {
  return { id: c.id, status: c.status, total: c.total, sent: c.sent, failed: c.failed, skipped: c.skipped }
}

async function processNextCampaignStepUnlocked(
  campaignId: string,
  opts: { overrideWindow?: boolean },
): Promise<CampaignStepResult | null> {
  const campaign = await db.smsCampaign.findUnique({ where: { id: campaignId } })
  if (!campaign || (campaign.status !== 'DRAFT' && campaign.status !== 'RUNNING')) return null

  // ساعات سکوت — هیچ ردیفی لمس نمی‌شود؛ وضعیت کمپین هم تغییر نمی‌کند، فقط «این صفحه را نزن».
  if (!opts.overrideWindow && !isWithinSendWindow()) {
    return { done: false, processed: 0, campaign: toCounters(campaign) }
  }

  const page = await db.smsCampaignRecipient.findMany({
    where: { campaignId, status: 'PENDING' },
    orderBy: { createdAt: 'asc' },
    take: CAMPAIGN_PAGE_SIZE,
  })

  let sent = 0
  let failed = 0

  // dryRun کمپین هیچ فراخوانی پروایدری ندارد — جدا از devMode خودِ پروایدر (کارت ۰۲)، تا یک
  // مسیر سوم ساخته نشود.
  const provider = page.length && !campaign.dryRun ? await resolveSmsProvider() : null

  for (const recipient of page) {
    if (campaign.dryRun) {
      await db.smsCampaignRecipient.update({
        where: { id: recipient.id },
        data: { status: 'SENT', providerMessageId: 'dry-run', sentAt: new Date() },
      })
      sent++
      continue
    }
    try {
      if (!campaign.templateId) throw new Error('شناسهٔ قالب کمپین موجود نیست')
      if (!provider?.sendVerify) throw new Error('پروایدر پیامک sendVerify را پشتیبانی نمی‌کند')
      const result = await provider.sendVerify({
        mobile: recipient.mobile,
        templateId: campaign.templateId,
        parameters: [{ name: 'NAME', value: recipient.fullName ?? '' }],
      })
      if (!result.success) throw new Error(result.error ?? result.message ?? 'ارسال ناموفق بود')
      await db.smsCampaignRecipient.update({
        where: { id: recipient.id },
        data: { status: 'SENT', providerMessageId: extractProviderMessageId(result.data), sentAt: new Date() },
      })
      sent++
    } catch (err) {
      // خطای پروایدر فقط همین گیرنده را می‌سوزاند — صفحه قطعاً ادامه می‌یابد.
      await db.smsCampaignRecipient.update({
        where: { id: recipient.id },
        data: { status: 'FAILED', error: (err instanceof Error ? err.message : String(err)).slice(0, 300), sentAt: new Date() },
      })
      failed++
    }
  }

  const remaining = await db.smsCampaignRecipient.count({ where: { campaignId, status: 'PENDING' } })
  const isDone = remaining === 0

  const updated = await db.smsCampaign.update({
    where: { id: campaign.id },
    data: {
      sent: campaign.sent + sent,
      failed: campaign.failed + failed,
      status: isDone ? 'DONE' : 'RUNNING',
      startedAt: campaign.startedAt ?? new Date(),
      finishedAt: isDone ? new Date() : null,
    },
  })

  return { done: isDone, processed: page.length, campaign: toCounters(updated) }
}
