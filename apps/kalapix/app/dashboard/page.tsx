'use client'

import { Card, CardContent, CardHeader, CardHeading, CardTable, Badge, Skeleton, EmptyState, Button, KeenIcon, Container } from '@atlas/ui'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useStats } from '@/hooks/use-stats'
import { useDiscoveryStatus, useResumeDiscovery } from '@/hooks/use-discovery-status'
import { useUndoToast } from '@/hooks/use-undo-toast'
import { kalapixRequest } from '@/lib/kalapix-client'
import type { KalapixIssue } from '@/lib/types'

type ResolveIssueResult = KalapixIssue & { undoLogId: number }

function formatNumber(value: number): string {
  return new Intl.NumberFormat('fa-IR').format(value)
}

function KpiTile({ label, value, loading }: { label: string; value: number | undefined; loading: boolean }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-1.5">
        <span className="text-sm text-muted-foreground">{label}</span>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <span className="text-2xl font-bold text-mono">{formatNumber(value ?? 0)}</span>
        )}
      </CardContent>
    </Card>
  )
}

const SEVERITY_VARIANT: Record<string, 'destructive' | 'warning' | 'secondary'> = {
  ERROR: 'destructive',
  CRITICAL: 'destructive',
  WARNING: 'warning',
  INFO: 'secondary',
}

function DiscoveryPauseBanner() {
  const { data: status } = useDiscoveryStatus()
  const resumeMutation = useResumeDiscovery()

  if (!status?.paused) return null

  return (
    <Card className="border-warning">
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-medium text-mono">
            حلقهٔ کشف دامنه روی CAPTCHA گوگل متوقف (pause) شده
          </span>
          <span className="text-sm text-muted-foreground">
            بارکد: <span className="font-mono">{status.barcode}</span>
            {status.pausedAt && ` — از ${new Date(status.pausedAt).toLocaleString('fa-IR')}`}
          </span>
          <span className="text-xs text-muted-foreground">
            اول در مرورگر خودت google.com را باز کن و CAPTCHA را حل کن، بعد این دکمه را بزن.
          </span>
        </div>
        <Button
          variant="primary"
          disabled={resumeMutation.isPending}
          onClick={() => {
            resumeMutation.mutate(undefined, {
              onSuccess: () => toast.success('تأیید شد — حلقهٔ کشف ادامه پیدا می‌کند'),
              onError: (error: Error) => toast.error(error.message),
            })
          }}
        >
          تأیید کردم، ادامه بده
        </Button>
      </CardContent>
    </Card>
  )
}

export default function DashboardPage() {
  const { data: stats, isLoading, isError } = useStats()
  const queryClient = useQueryClient()
  const { notifyWithUndo } = useUndoToast()

  const invalidateStats = () => queryClient.invalidateQueries({ queryKey: ['kalapix', 'stats'] })

  const resolveMutation = useMutation({
    mutationFn: (issueId: number) =>
      kalapixRequest<ResolveIssueResult>(`issues/${issueId}/resolve`, { method: 'POST' }),
    onSuccess: (result) => {
      notifyWithUndo('مشکل حل شد', result.undoLogId, invalidateStats)
      invalidateStats()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  if (isError) {
    return (
      <Container>
        <EmptyState title="دریافت آمار داشبورد ناموفق بود" description="لطفاً بعداً دوباره تلاش کنید." />
      </Container>
    )
  }

  return (
    <Container className="flex flex-col gap-5">
      <DiscoveryPauseBanner />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiTile label="کل تصاویر" value={stats?.totalImages} loading={isLoading} />
        <KpiTile label="تصاویر تأییدشده" value={stats?.verifiedImages} loading={isLoading} />
        <KpiTile label="کاندیداهای در انتظار" value={stats?.imageCandidatesPending} loading={isLoading} />
        <KpiTile label="محصولات دارای تصویر" value={stats?.matchedProducts} loading={isLoading} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiTile label="کل محصولات" value={stats?.totalProducts} loading={isLoading} />
        <KpiTile label="محصولات بدون تصویر" value={stats?.unmatchedProducts} loading={isLoading} />
        <KpiTile label="تصاویر تکراری" value={stats?.duplicateImages} loading={isLoading} />
        <KpiTile label="گوگل تأییدنشده" value={stats?.googleUnverified} loading={isLoading} />
      </div>

      <Card>
        <CardHeader>
          <CardHeading>وضعیت همگام‌سازی سایت‌ها</CardHeading>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {isLoading && <Skeleton className="h-24 w-full" />}
          {!isLoading && (stats?.sites.length ?? 0) === 0 && (
            <p className="text-sm text-muted-foreground">سایتی یافت نشد.</p>
          )}
          {!isLoading &&
            stats?.sites.map((site) => (
              <div key={site.id} className="flex flex-wrap items-center gap-4 border-b border-border last:border-0 pb-3 last:pb-0">
                <div className="min-w-32">
                  <p className="font-medium text-mono">{site.name}</p>
                  <p className="text-xs text-muted-foreground">{site.domain}</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge variant="secondary">کل: {formatNumber(site.total)}</Badge>
                    <Badge variant="secondary">آماده: {formatNumber(site.pendingReady)}</Badge>
                    <Badge variant="secondary">در انتظار گوگل: {formatNumber(site.pendingGoogle)}</Badge>
                    <Badge variant="secondary">بدون تصویر: {formatNumber(site.pendingNoImage)}</Badge>
                    <Badge variant="secondary">همگام‌شده: {formatNumber(site.synced)}</Badge>
                    {site.failed > 0 && <Badge variant="destructive">ناموفق: {formatNumber(site.failed)}</Badge>}
                    {site.noImage > 0 && (
                      <Badge variant="secondary">بدون تصویر verified: {formatNumber(site.noImage)}</Badge>
                    )}
                    {site.outdatedReady > 0 && (
                      <Badge variant="warning">قدیمی آماده: {formatNumber(site.outdatedReady)}</Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                    <Badge variant="secondary" appearance="outline" size="sm">
                      محصولات ووکامرس: {formatNumber(site.wcProductCount)}
                    </Badge>
                    <Badge variant="secondary" appearance="outline" size="sm">
                      دارای تصویر در ووکامرس: {formatNumber(site.hasImage)}
                    </Badge>
                    {site.notInWc > 0 && (
                      <Badge variant="warning" appearance="outline" size="sm">
                        خارج از ووکامرس: {formatNumber(site.notInWc)}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <CardHeading>مشکلات حل‌نشده</CardHeading>
          </CardHeader>
          <CardTable className="p-5 gap-2.5 flex flex-col">
            {isLoading && <Skeleton className="h-40 w-full" />}
            {!isLoading && (stats?.issues.length ?? 0) === 0 && (
              <p className="text-sm text-muted-foreground">مشکل حل‌نشده‌ای وجود ندارد.</p>
            )}
            {!isLoading &&
              stats?.issues.map((issue) => (
                <div key={issue.id} className="flex items-start gap-2 text-sm">
                  <Badge variant={SEVERITY_VARIANT[issue.severity] ?? 'secondary'} className="shrink-0">
                    {issue.severity}
                  </Badge>
                  <div className="flex flex-col flex-1">
                    <span className="text-mono">{issue.message || issue.category}</span>
                    {issue.barcode && (
                      <span className="text-xs text-muted-foreground font-mono">{issue.barcode}</span>
                    )}
                  </div>
                  <Button
                    mode="icon"
                    variant="ghost"
                    className="h-6 w-6 shrink-0"
                    title="حل مشکل"
                    disabled={resolveMutation.isPending}
                    onClick={() => resolveMutation.mutate(issue.id)}
                  >
                    <KeenIcon icon="check" className="text-xs" />
                  </Button>
                </div>
              ))}
          </CardTable>
        </Card>

        <Card>
          <CardHeader>
            <CardHeading>لاگ اخیر</CardHeading>
          </CardHeader>
          <CardTable className="p-5 gap-2.5 flex flex-col">
            {isLoading && <Skeleton className="h-40 w-full" />}
            {!isLoading && (stats?.recentLog.length ?? 0) === 0 && (
              <p className="text-sm text-muted-foreground">لاگی ثبت نشده است.</p>
            )}
            {!isLoading &&
              stats?.recentLog.map((log) => (
                <div key={log.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-mono">{log.action}</span>
                  <span className="text-xs text-muted-foreground">{log.status}</span>
                </div>
              ))}
          </CardTable>
        </Card>
      </div>
    </Container>
  )
}
