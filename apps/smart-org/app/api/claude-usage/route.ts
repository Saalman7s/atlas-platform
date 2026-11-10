// GET /api/claude-usage — SMO-M38 card 1. Reads the JSON snapshot
// `scripts/claude-usage-collector.py` writes every 5 minutes (systemd
// timer, see `deploy/systemd/README.md`) and adds a `stale` flag per
// account for the dashboard card to render.
//
// Gate — SMO-M38/2 fix: the SAME "OWNER or PlatformAdmin" rule as the
// console's `scopeFor` (`lib/console/auth`, card ۶۶), reused rather than
// re-invented — card 1 had this `isPlatformAdmin`-only, which meant
// Saeed (a workspace OWNER, not a PlatformAdmin row) could never read
// it. `linuxUser: null` is deliberate: the `'own'` scope (a non-OWNER
// member with a pinned station) is for the console, not for these three
// named CLI accounts, so it's excluded here same as on the dashboard
// page. Auth gate is `proxy.ts` for "signed in at all"; `currentUser()`
// below is the only source of `role`/`isPlatformAdmin` and is checked as
// defence in depth.
import { NextResponse } from 'next/server'
import { readFile } from 'node:fs/promises'
import { currentUser } from '@/lib/current-user'
import { scopeFor } from '@/lib/console/auth'

export const dynamic = 'force-dynamic'

// Same default as the collector script — keep in sync with
// `scripts/claude-usage-collector.py`'s DEFAULT_OUTPUT and
// `SMART_ORG_CLAUDE_USAGE_OUTPUT`.
const OUTPUT_PATH = process.env.SMART_ORG_CLAUDE_USAGE_OUTPUT?.trim() || '/tmp/smart-org-claude-usage.json'

// Sample older than this, or `ok: false`, counts as stale for the UI.
const STALE_AFTER_MS = 15 * 60 * 1000

interface UsageWindow {
  utilization: number
  resets_at: string | null
}

interface AccountSample {
  account: string
  configDir: string
  subscriptionType: string | null
  ok: boolean
  error: string | null
  errorKind?: 'login_expired' | 'http' | null
  fetchedAt: string | null
  five_hour: UsageWindow | null
  seven_day: UsageWindow | null
}

interface SnapshotFile {
  generatedAt: string
  accounts: AccountSample[]
}

interface AccountResponse extends AccountSample {
  stale: boolean
}

function err(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status })
}

function isStale(sample: AccountSample): boolean {
  if (!sample.ok) return true
  if (!sample.fetchedAt) return true
  const fetchedAtMs = Date.parse(sample.fetchedAt)
  if (!Number.isFinite(fetchedAtMs)) return true
  return Date.now() - fetchedAtMs > STALE_AFTER_MS
}

export async function GET() {
  const user = await currentUser()
  if (!user?.id) return err('احراز هویت نشدید', 401)
  const scope = scopeFor({ role: user.role ?? 'MEMBER', isPlatformAdmin: Boolean(user.isPlatformAdmin), linuxUser: null })
  if (scope?.kind !== 'all') {
    return err('فقط مالک محیط کاری یا مدیریت پلتفرم دسترسی دارد', 403)
  }

  let raw: string
  try {
    raw = await readFile(OUTPUT_PATH, 'utf-8')
  } catch {
    // The collector has never run yet (or the timer is down) — not a
    // panel bug, so 200 with an empty snapshot, not a 5xx.
    return NextResponse.json({ success: true, data: { generatedAt: null, accounts: [] } })
  }

  let parsed: SnapshotFile
  try {
    parsed = JSON.parse(raw) as SnapshotFile
  } catch {
    return err('فایل نمونه‌ی مصرف خراب است', 500)
  }

  const accounts: AccountResponse[] = (parsed.accounts ?? []).map((sample) => ({
    ...sample,
    stale: isStale(sample),
  }))

  return NextResponse.json({
    success: true,
    data: { generatedAt: parsed.generatedAt ?? null, accounts },
  })
}
