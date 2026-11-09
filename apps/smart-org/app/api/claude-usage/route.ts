// GET /api/claude-usage — SMO-M38 card 1. Reads the JSON snapshot
// `scripts/claude-usage-collector.py` writes every 5 minutes (systemd
// timer, see `deploy/systemd/README.md`) and adds a `stale` flag per
// account for the dashboard card to render.
//
// Platform-admin only: this is Claude CLI account usage for the three
// internal stations (saeed/zeynali/redman), not workspace/tenant data —
// no `WorkspaceRole` has any business reading it, unlike the
// `OWNER|ADMIN`-gated endpoints elsewhere in this directory
// (`app/api/users/route.ts`, `app/api/staff-access/route.ts`). Auth gate
// is `proxy.ts` for "signed in at all"; `currentUser()` below is the
// only source of `isPlatformAdmin` and is checked as defence in depth.
import { NextResponse } from 'next/server'
import { readFile } from 'node:fs/promises'
import { currentUser } from '@/lib/current-user'

export const dynamic = 'force-dynamic'

// Same default as the collector script — keep in sync with
// `scripts/claude-usage-collector.py`'s DEFAULT_OUTPUT and
// `SMART_ORG_CLAUDE_USAGE_OUTPUT`.
const OUTPUT_PATH = process.env.SMART_ORG_CLAUDE_USAGE_OUTPUT?.trim() || '/tmp/smart-org-claude-usage.json'

// Sample older than this, or `ok: false`, counts as stale for the UI.
const STALE_AFTER_MS = 15 * 60 * 1000

interface UsageWindow {
  utilization: number
  resets_at: string
}

interface AccountSample {
  account: string
  configDir: string
  subscriptionType: string | null
  ok: boolean
  error: string | null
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
  if (!user.isPlatformAdmin) {
    return err('فقط مدیریت پلتفرم به این بخش دسترسی دارد', 403)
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
