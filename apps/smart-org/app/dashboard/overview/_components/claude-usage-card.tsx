'use client'

// SMO-M38 card 1 — «سقف ۵ ساعته و هفتگی حساب‌های Claude». Platform-admin-only
// section of the main dashboard (mounted from `../page.tsx` only inside its
// `user.isPlatformAdmin` branch — this file does not re-check that itself,
// same division of responsibility as every other `_components` child here).
//
// Data: `GET /api/claude-usage`, itself a read of the JSON snapshot
// `scripts/claude-usage-collector.py` writes every 5 minutes. Polling here
// (`refetchInterval`) is the card's own "auto-refresh every 60s" — same
// `@tanstack/react-query` pattern as `components/layouts/sidebar/
// sidebar-notifications.tsx`'s unread-count poll.
//
// Donut: `ProgressCircle` from `@atlas/ui` (`components/ui/progress.tsx`) —
// an SVG circular progress already in the shared package, so no new chart
// dependency (apexcharts/react-apexcharts, present in the repo root and in
// etebar/aatilis-panel/shaback, but NOT declared in `apps/smart-org/
// package.json`) was needed or added. See report for the full reasoning.
import { useQuery } from '@tanstack/react-query'
import { Badge, Card, CardContent, CardHeader, CardHeading, CardTitle, KeenIcon, Progress, ProgressCircle } from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { toPersianDigits } from '@/app/dashboard/console/strings'

interface UsageWindow {
  utilization: number
  resets_at: string | null
}

interface AccountUsage {
  account: string
  subscriptionType: string | null
  ok: boolean
  error: string | null
  errorKind?: 'login_expired' | 'http' | null
  fetchedAt: string | null
  five_hour: UsageWindow | null
  seven_day: UsageWindow | null
  stale: boolean
}

interface UsageResponse {
  generatedAt: string | null
  accounts: AccountUsage[]
}

type Tone = 'success' | 'warning' | 'danger'

function toneFor(utilization: number): Tone {
  if (utilization > 85) return 'danger'
  if (utilization >= 60) return 'warning'
  return 'success'
}

const TONE_TEXT_CLASS: Record<Tone, string> = {
  success: 'text-[var(--color-success-accent,var(--color-green-600))]',
  warning: 'text-[var(--color-warning-accent,var(--color-yellow-600))]',
  danger: 'text-destructive',
}

const TONE_BADGE_VARIANT: Record<Tone, 'success' | 'warning' | 'destructive'> = {
  success: 'success',
  warning: 'warning',
  danger: 'destructive',
}

function formatPercent(value: number): string {
  return `${toPersianDigits(Math.round(value))}٪`
}

/** "۳ ساعت دیگر" — `resets_at` is always in the future for a live sample;
 * a non-positive diff means the window should already have reset (stale
 * data, or we polled right at the boundary) — rendered as «در حال بازنشانی»
 * rather than a nonsensical negative duration. */
function relativeFutureFa(iso: string): string {
  const targetMs = Date.parse(iso)
  if (!Number.isFinite(targetMs)) return '—'
  const diffMs = targetMs - Date.now()
  if (diffMs <= 0) return 'در حال بازنشانی'
  const minutes = Math.round(diffMs / 60_000)
  if (minutes < 60) return `${toPersianDigits(Math.max(minutes, 1))} دقیقه دیگر`
  const hours = Math.round(minutes / 60)
  if (hours < 48) return `${toPersianDigits(hours)} ساعت دیگر`
  const days = Math.round(hours / 24)
  return `${toPersianDigits(days)} روز دیگر`
}

async function getUsage(): Promise<UsageResponse> {
  const res = await fetch('/api/claude-usage', { cache: 'no-store' })
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: UsageResponse; error?: string } | null
  if (!res.ok || !body?.success || !body.data) throw new Error(body?.error ?? 'دریافت مصرف ناموفق بود')
  return body.data
}

function Donut({ label, window }: { label: string; window: UsageWindow | null }) {
  if (!window) {
    return (
      <div className="flex flex-col items-center gap-2">
        <div className="flex size-20 items-center justify-center rounded-full border border-dashed border-border text-xs text-muted-foreground">
          —
        </div>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    )
  }
  const tone = toneFor(window.utilization)
  const remaining = Math.max(0, 100 - window.utilization)
  return (
    <div className="flex flex-col items-center gap-2">
      <ProgressCircle value={window.utilization} size={80} strokeWidth={7} indicatorClassName={TONE_TEXT_CLASS[tone]}>
        <span className={`text-sm font-semibold ${TONE_TEXT_CLASS[tone]}`}>{formatPercent(window.utilization)}</span>
      </ProgressCircle>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-[11px] text-muted-foreground">باقی: {formatPercent(remaining)}</p>
      {window.resets_at ? (
        <>
          <p className="text-[11px] text-muted-foreground">{toJalaliDateTime(window.resets_at)}</p>
          <p className="text-[11px] text-muted-foreground">{relativeFutureFa(window.resets_at)}</p>
        </>
      ) : (
        <p className="text-[11px] text-muted-foreground">پنجره‌ی فعالی نیست</p>
      )}
    </div>
  )
}

function ComparisonBar({ label, accounts, pick }: { label: string; accounts: AccountUsage[]; pick: (a: AccountUsage) => UsageWindow | null }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      {accounts.map((account) => {
        const window = pick(account)
        const remaining = window ? Math.max(0, 100 - window.utilization) : null
        const tone = window ? toneFor(window.utilization) : 'success'
        return (
          <div key={account.account} className="flex items-center gap-2">
            <span dir="ltr" className="w-16 shrink-0 text-end text-xs text-muted-foreground">
              {account.account}
            </span>
            <Progress
              value={remaining ?? 0}
              className="h-2 flex-1"
              indicatorClassName={tone === 'success' ? 'bg-[var(--color-success-accent,var(--color-green-500))]' : tone === 'warning' ? 'bg-[var(--color-warning-accent,var(--color-yellow-500))]' : 'bg-destructive'}
            />
            <span className="w-10 shrink-0 text-xs text-muted-foreground">{remaining === null ? '—' : formatPercent(remaining)}</span>
          </div>
        )
      })}
    </div>
  )
}

export function ClaudeUsageCard() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['claude-usage'],
    queryFn: getUsage,
    refetchInterval: 60_000,
  })

  const accounts = data?.accounts ?? []

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle className="flex items-center gap-2">
            <KeenIcon icon="cpu" className="text-base" />
            سقف ۵ ساعته و هفتگی حساب‌های Claude
          </CardTitle>
        </CardHeading>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">در حال بار‌گیری…</p>
        ) : isError ? (
          <p className="text-sm text-destructive">دریافت مصرف ناموفق بود.</p>
        ) : accounts.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <KeenIcon icon="information-2" className="text-2xl text-muted-foreground" />
            <p className="text-sm text-muted-foreground">هنوز نمونه‌ای ثبت نشده — تایمر جمع‌آوری را بررسی کنید.</p>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              {accounts.map((account) => (
                <div key={account.account} className="rounded-xl border border-border p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span dir="ltr" className="text-sm font-medium text-foreground">
                      {account.account}
                    </span>
                    {account.errorKind === 'login_expired' && !account.ok && (
                      <Badge variant="destructive" className="text-[10px]">
                        ورود منقضی
                      </Badge>
                    )}
                    {account.stale && account.errorKind !== 'login_expired' && (
                      <Badge variant="warning" className="text-[10px]">
                        کهنه
                        {account.fetchedAt && ` — ${toJalaliDateTime(account.fetchedAt)}`}
                      </Badge>
                    )}
                    {!account.stale && !account.ok && account.errorKind !== 'login_expired' && (
                      <Badge variant="destructive" className="text-[10px]">
                        خطا
                      </Badge>
                    )}
                  </div>
                  {!account.ok && account.errorKind === 'login_expired' ? (
                    <p className="mb-2 text-[11px] text-destructive">
                      ورود این حساب منقضی شده — روی سرور <span dir="ltr">claude auth login</span> را برای «{account.account}» اجرا کنید.
                      {account.fetchedAt && ` آخرین نمونه‌ی سالم: ${toJalaliDateTime(account.fetchedAt)}`}
                    </p>
                  ) : (
                    !account.ok && account.error && <p className="mb-2 text-[11px] text-destructive">{account.error}</p>
                  )}
                  <div className="flex items-center justify-around gap-2">
                    <Donut label="۵ ساعته" window={account.five_hour} />
                    <Donut label="هفتگی" window={account.seven_day} />
                  </div>
                  {account.five_hour && (
                    <div className="mt-2 flex justify-center">
                      <Badge variant={TONE_BADGE_VARIANT[toneFor(account.five_hour.utilization)]} className="text-[10px]">
                        مصرف‌شده ۵ساعته: {formatPercent(account.five_hour.utilization)}
                      </Badge>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <ComparisonBar label="باقی‌مانده — ۵ ساعته" accounts={accounts} pick={(a) => a.five_hour} />
              <ComparisonBar label="باقی‌مانده — هفتگی" accounts={accounts} pick={(a) => a.seven_day} />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
