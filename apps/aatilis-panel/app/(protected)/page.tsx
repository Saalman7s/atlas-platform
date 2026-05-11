'use client';

import { type ReactNode } from 'react';
import Link from 'next/link';
import {
  Archive,
  Globe,
  Network,
  Plus,
  ShieldAlert,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarHeading,
} from '@/layouts/main/components/toolbar';
import { useDashboardOverview } from '@/hooks/useAPI';
import { EarningsChart } from './components/main/light-sidebar/components/earnings-chart';
import { Highlights } from './components/main/light-sidebar/components/highlights';
import { Teams } from './components/main/light-sidebar/components/teams';
import { TeamMeeting } from './components/main/light-sidebar/components/team-meeting';

const PLAN_LABELS: Record<string, string> = {
  BASIC: 'پایه',
  GROWTH: 'رشد',
  PRO: 'حرفه‌ای',
  ENTERPRISE: 'سازمانی',
};

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  href: string;
}

function StatCard({ icon, label, value, sub, href }: StatCardProps) {
  return (
    <Link href={href} className="block">
      <Card className="hover:shadow-md transition-shadow h-full">
        <CardContent className="p-6 flex flex-col gap-4">
          <div className="p-2.5 rounded-lg bg-primary/10 text-primary w-fit">
            {icon}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-3xl font-bold text-mono">{value}</span>
            <span className="text-sm font-medium text-foreground">{label}</span>
            {sub && (
              <span className="text-xs text-muted-foreground">{sub}</span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function DashboardPage() {
  const { data, isLoading } = useDashboardOverview();

  const summary = data?.summary;
  const monthlyActivity = data?.monthlyActivity ?? [];
  const recentSites = data?.recentSites ?? [];
  const nextEvents = data?.nextEvents;

  const hasSubscription = !!summary?.subscription;
  const hasSites = (summary?.sitesTotal ?? 0) > 0;

  const planLabel = summary?.subscription?.plan
    ? (PLAN_LABELS[summary.subscription.plan] ?? summary.subscription.plan)
    : '—';

  const subscriptionSub = summary?.subscription?.expiresAt
    ? `انقضا: ${new Date(summary.subscription.expiresAt).toLocaleDateString('fa-IR')}`
    : undefined;

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading
            title="داشبورد"
            description="خلاصه وضعیت هاستینگ شما"
          />
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-5 lg:gap-7.5">
          {/* No subscription banner */}
          {!isLoading && !hasSubscription && (
            <Card className="border-amber-300 bg-amber-50 dark:bg-amber-950/20">
              <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <ShieldAlert className="size-5 text-amber-500 shrink-0" />
                  <div>
                    <p className="font-medium text-amber-800 dark:text-amber-300">
                      شما هنوز اشتراکی ندارید
                    </p>
                    <p className="text-sm text-amber-700 dark:text-amber-400">
                      برای شروع استفاده از پنل، یک پلن انتخاب کنید.
                    </p>
                  </div>
                </div>
                <Button asChild size="sm">
                  <Link href="/account/billing/plans">انتخاب پلن</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* No sites CTA */}
          {!isLoading && hasSubscription && !hasSites && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Globe className="size-5 text-primary shrink-0" />
                  <div>
                    <p className="font-medium text-mono">
                      هنوز سایتی ندارید
                    </p>
                    <p className="text-sm text-muted-foreground">
                      اولین سایت وردپرس خود را بسازید.
                    </p>
                  </div>
                </div>
                <Button asChild size="sm">
                  <Link href="/dashboard/sites">
                    <Plus className="size-4 me-1.5" />
                    ساخت اولین سایت
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* 4 Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-7.5">
            <StatCard
              icon={<Globe className="size-5" />}
              label="سایت‌ها"
              value={isLoading ? '…' : (summary?.sitesTotal ?? 0)}
              sub={
                summary?.activeSites !== undefined
                  ? `${summary.activeSites} فعال`
                  : undefined
              }
              href="/dashboard/sites"
            />
            <StatCard
              icon={<Network className="size-5" />}
              label="دامنه‌ها"
              value={isLoading ? '…' : (summary?.domainsTotal ?? 0)}
              sub={
                summary?.activeDomains !== undefined
                  ? `${summary.activeDomains} فعال`
                  : undefined
              }
              href="/dashboard/domains"
            />
            <StatCard
              icon={<Layers className="size-5" />}
              label="پلن فعلی"
              value={isLoading ? '…' : planLabel}
              sub={subscriptionSub}
              href="/account/billing/plans"
            />
            <StatCard
              icon={<Archive className="size-5" />}
              label="بکاپ‌ها"
              value={isLoading ? '…' : (summary?.backupsTotal ?? 0)}
              href="/dashboard/backups"
            />
          </div>

          {/* Highlights + Chart */}
          <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
            <div className="lg:col-span-1">
              <Highlights limit={5} summary={summary} />
            </div>
            <div className="lg:col-span-2">
              <EarningsChart monthlyActivity={monthlyActivity} />
            </div>
          </div>

          {/* Upcoming events + Recent sites */}
          <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
            <div className="lg:col-span-1">
              <TeamMeeting nextEvents={nextEvents} />
            </div>
            <div className="lg:col-span-2">
              <Teams sites={recentSites} />
            </div>
          </div>
        </div>
      </Container>
    </>
  );
}
