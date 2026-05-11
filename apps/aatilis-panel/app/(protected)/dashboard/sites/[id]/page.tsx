// src/app/(protected)/dashboard/sites/[id]/page.tsx
'use client';

import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { BarChart3, FileText, Globe, ShieldCheck, Database, Calendar } from 'lucide-react';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarActions, ToolbarHeading } from '@/layouts/main/components/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useSite } from '@/hooks/useAPI';
import { getSiteDisplayName, getSiteUrl } from '@/lib/site-utils';

const statusLabel = (status: string) => {
  if (status === 'ACTIVE') return 'فعال';
  if (status === 'INSTALLING') return 'در حال نصب';
  if (status === 'PENDING') return 'در انتظار';
  if (status === 'SUSPENDED') return 'تعلیق';
  return 'غیرفعال';
};

export default function SiteDetailsPage() {
  const params = useParams<{ id: string }>();
  const siteId = params?.id || null;
  const { data, isLoading, error } = useSite(siteId);
  const site = data?.site;

  // ── عنوان نمایشی و URL ──────────────────────────────────────────────────
  const displayName  = site ? getSiteDisplayName(site) : '';
  const siteUrl      = site ? getSiteUrl(site) : '';
  const wpAdminUrl   = siteUrl ? `${siteUrl}/wp-admin` : '#';

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading
            title="آمار سایت"
            description="نمای کلی وضعیت سایت و اطلاعات پایه"
          />
          <ToolbarActions>
            <Link href={siteId ? `/dashboard/sites/${siteId}/files` : '/dashboard/file-manager'}>
              <Button className="gap-2">
                <FileText className="w-4 h-4" />
                فایل منیجر
              </Button>
            </Link>
            <Link href="/dashboard/sites">
              <Button variant="outline">بازگشت به سایت‌ها</Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-6">
          {isLoading ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                در حال بارگذاری اطلاعات سایت...
              </CardContent>
            </Card>
          ) : error || !site ? (
            <Card>
              <CardContent className="py-10 text-center text-destructive">
                خطا در بارگذاری اطلاعات سایت
              </CardContent>
            </Card>
          ) : (
            <>
              {/* ── کارت عنوان + آمار کلی ─────────────────────────────── */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    {/* aatilis.local یا aatilis.ir — نه aatilis-local.aatilis.ir */}
                    <span dir="ltr">{displayName}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <StatItem
                      icon={<Globe className="w-4 h-4" />}
                      label="دامنه"
                      value={displayName}
                      href={siteUrl || undefined}
                    />
                    <StatItem
                      icon={<Database className="w-4 h-4" />}
                      label="نسخه وردپرس"
                      value={site.wpVersion || '-'}
                    />
                    <StatItem
                      icon={<ShieldCheck className="w-4 h-4" />}
                      label="SSL"
                      value={site.sslEnabled ? 'فعال' : 'غیرفعال'}
                    />
                    <StatItem
                      icon={<Calendar className="w-4 h-4" />}
                      label="وضعیت"
                      value={statusLabel(site.status)}
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="grid gap-5 lg:grid-cols-2">
                {/* ── اطلاعات فنی ─────────────────────────────────────── */}
                <Card>
                  <CardHeader>
                    <CardTitle>اطلاعات فنی</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p dir="ltr">
                      <span className="text-muted-foreground">Site ID: </span>
                      {site.id}
                    </p>
                    {/* subdomain فقط برای مقاصد داخلی است، نه عنوان سایت */}
                    <p dir="ltr">
                      <span className="text-muted-foreground">Subdomain: </span>
                      {site.subdomain}
                    </p>
                    {/* نمایش aaPanelSiteName در صورت وجود */}
                    {site.aaPanelSiteName && (
                      <p dir="ltr">
                        <span className="text-muted-foreground">aaPanel Name: </span>
                        {site.aaPanelSiteName}
                      </p>
                    )}
                    <p>
                      <span className="text-muted-foreground">LiteSpeed Cache: </span>
                      {site.litespeedCache ? 'فعال' : 'غیرفعال'}
                    </p>
                    <p>
                      <span className="text-muted-foreground">بازدید ماهانه: </span>
                      {site.monthlyVisits ?? 0}
                    </p>
                    <p>
                      <span className="text-muted-foreground">مصرف دیسک: </span>
                      {site.diskUsage ? `${site.diskUsage} MB` : '-'}
                    </p>
                    {/* لینک مستقیم WP Admin */}
                    <p>
                      <a
                        href={wpAdminUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline-offset-4 hover:underline text-xs"
                        dir="ltr"
                      >
                        {wpAdminUrl}
                      </a>
                    </p>
                  </CardContent>
                </Card>

                {/* ── زمان‌بندی ────────────────────────────────────────── */}
                <Card>
                  <CardHeader>
                    <CardTitle>زمان‌بندی</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p>
                      <span className="text-muted-foreground">تاریخ ایجاد: </span>
                      {new Date(site.createdAt).toLocaleString('fa-IR')}
                    </p>
                    <p>
                      <span className="text-muted-foreground">آخرین بروزرسانی: </span>
                      {new Date(site.updatedAt).toLocaleString('fa-IR')}
                    </p>
                    <p>
                      <span className="text-muted-foreground">انقضای SSL: </span>
                      {site.sslExpiresAt
                        ? new Date(site.sslExpiresAt).toLocaleDateString('fa-IR')
                        : '-'}
                    </p>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </div>
      </Container>
    </Fragment>
  );
}

// ── StatItem ─────────────────────────────────────────────────────────────────

function StatItem({
  icon,
  label,
  value,
  href,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  href?: string;
}) {
  return (
    <div className="rounded-xl border p-4">
      <p className="text-xs text-muted-foreground mb-2 flex items-center gap-2">
        {icon}
        {label}
      </p>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium break-all text-primary hover:underline underline-offset-2"
          dir="ltr"
        >
          {value}
        </a>
      ) : (
        <p className="font-medium break-all" dir="ltr">
          {value}
        </p>
      )}
    </div>
  );
}
