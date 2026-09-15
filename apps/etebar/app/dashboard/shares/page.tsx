'use client'

// Source: apps/etebar/app/dashboard/credits/page.tsx (Toolbar + DataGrid) + app/dashboard/settings/_components/settings-tabs.tsx (Tabs)
import { Suspense, useState } from 'react'
import Link from 'next/link'
import { Users, Layers, Wallet, Briefcase } from 'lucide-react'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardContent } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import { useShareStats } from '@/hooks/use-shares'
import { formatNumber } from '@/lib/utils/format'
import { employmentTypeLabels } from '@/lib/constants/personnel'
import { SharesTable } from './_components/shares-table'
import { AddShareholderDialog } from './_components/add-shareholder-dialog'
import { PendingApprovalTable } from './_components/pending-approval-table'
import { RefundTable } from './_components/refund-table'
import { NeedsCorrectionTable } from './_components/needs-correction-table'
import { IdentityBatchPanel } from './_components/identity-batch-panel'

/* ───────── StatCard ───────── */

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  sub?: string
  color: string
}

function StatCard({ icon: Icon, label, value, sub, color }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div className={`size-10 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="size-5" />
          </div>
        </div>
        <div className="mt-auto">
          <p className="text-sm text-muted-foreground mb-1">{label}</p>
          <p className="text-2xl font-semibold text-mono">{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

interface EmploymentBreakdownCardProps {
  icon: React.ComponentType<{ className?: string }>
  label: string
  color: string
  byType: { PERMANENT: number; CONTRACT: number; THIRD_PARTY: number }
}

function EmploymentBreakdownCard({ icon: Icon, label, color, byType }: EmploymentBreakdownCardProps) {
  return (
    <Card>
      <CardContent className="p-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div className={`size-10 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="size-5" />
          </div>
        </div>
        <div className="mt-auto">
          <p className="text-sm text-muted-foreground mb-1.5">{label}</p>
          <div className="flex flex-col gap-1">
            {(Object.keys(employmentTypeLabels) as Array<keyof typeof byType>).map((key) => (
              <div key={key} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{employmentTypeLabels[key]}</span>
                <span className="font-medium text-mono">{formatNumber(byType[key])}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

/* ───────── Page ───────── */

export default function SharesAdminPage() {
  const { t } = useTranslation()
  const [showAdd, setShowAdd] = useState(false)
  const { data: statsData, isLoading: statsLoading } = useShareStats()
  const stats = statsData?.data as
    | { totalShareholders: number; totalShares: number; totalValueRial: number; byType: { PERMANENT: number; CONTRACT: number; THIRD_PARTY: number } }
    | undefined

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>سهامداران</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت سهام تعاونی پرسنل</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => window.open('/api/shares/export/cooperative-chamber', '_blank')}
              data-testid="export-cooperative-chamber"
            >
              <KeenIcon icon="file-down" className="me-2 text-sm" />
              {t('shares.export.button')}
            </Button>
            <Link href="/dashboard/shares/bulk-import">
              <Button variant="secondary" size="sm">
                <KeenIcon icon="file-up" className="me-2 text-sm" />
                ورود دسته‌ای
              </Button>
            </Link>
            <Button variant="primary" size="sm" onClick={() => setShowAdd(true)}>
              <KeenIcon icon="plus" className="me-2 text-sm" />
              افزودن سهامدار جدید
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        {statsLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 mb-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 mb-5">
            <StatCard
              icon={Users}
              label="تعداد سهامداران"
              value={formatNumber(stats?.totalShareholders ?? 0)}
              sub="نفر دارای سهم"
              color="text-primary bg-primary/10"
            />
            <StatCard
              icon={Layers}
              label="تعداد کل سهام"
              value={formatNumber(stats?.totalShares ?? 0)}
              sub="سهم صادرشده"
              color="text-green-600 bg-green-500/10"
            />
            <StatCard
              icon={Wallet}
              label="ارزش کل سهام"
              value={formatNumber(stats?.totalValueRial ?? 0)}
              sub="ریال"
              color="text-yellow-600 bg-yellow-500/10"
            />
            <EmploymentBreakdownCard
              icon={Briefcase}
              label="تفکیک نوع استخدام"
              color="text-destructive bg-destructive/10"
              byType={stats?.byType ?? { PERMANENT: 0, CONTRACT: 0, THIRD_PARTY: 0 }}
            />
          </div>
        )}

        <Tabs defaultValue="shareholders" className="space-y-5">
          <TabsList variant="line" className="w-full justify-start">
            <TabsTrigger value="shareholders" data-testid="shares-tab-shareholders">{t('shares.tabs.shareholders')}</TabsTrigger>
            <TabsTrigger value="pending" data-testid="shares-tab-pending">{t('shares.tabs.pending')}</TabsTrigger>
            <TabsTrigger value="refund" data-testid="shares-tab-refund">{t('shares.tabs.refund')}</TabsTrigger>
            <TabsTrigger value="needs-correction" data-testid="shares-tab-needs-correction">{t('shares.tabs.needsCorrection')}</TabsTrigger>
            <TabsTrigger value="identity-batch" data-testid="shares-tab-identity-batch">{t('shares.tabs.identityBatch')}</TabsTrigger>
          </TabsList>

          <TabsContent value="shareholders">
            <Suspense
              fallback={
                <Card className="space-y-3 p-5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </Card>
              }
            >
              <SharesTable />
            </Suspense>
          </TabsContent>

          <TabsContent value="pending">
            <PendingApprovalTable />
          </TabsContent>

          <TabsContent value="refund">
            <RefundTable />
          </TabsContent>

          <TabsContent value="needs-correction">
            <NeedsCorrectionTable />
          </TabsContent>

          <TabsContent value="identity-batch">
            <IdentityBatchPanel />
          </TabsContent>
        </Tabs>
      </Container>

      {showAdd && <AddShareholderDialog onClose={() => setShowAdd(false)} />}
    </>
  )
}
