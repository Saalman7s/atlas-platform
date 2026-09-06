// src/app/(protected)/dashboard/sites/[id]/page.tsx
'use client';

import { Fragment, type ReactNode, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { BarChart3, FileText, Globe, ShieldCheck, Database, Calendar, KeyRound, Copy, Check, Sparkles } from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { Container } from '@atlas/ui';
import { Toolbar, ToolbarActions, ToolbarHeading } from '@/layouts/main/components/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Button } from '@atlas/ui';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@atlas/ui';
import { useSite, useSiteCredentials } from '@/hooks/useAPI';
import { getSiteDisplayName, getSiteUrl } from '@/lib/site-utils';
import { CustomDomainCard } from '@/components/sites/custom-domain-card';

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

  const credentials = useSiteCredentials();
  const [credentialsOpen, setCredentialsOpen] = useState(false);
  const [revealedPassword, setRevealedPassword] = useState<string | null>(null);
  const [alreadyViewed, setAlreadyViewed] = useState(false);
  const [copied, setCopied] = useState<'user' | 'pass' | null>(null);

  const handleShowCredentials = async () => {
    if (!siteId) return;
    try {
      const result = await credentials.mutateAsync(siteId);
      setRevealedPassword(result.password);
      setAlreadyViewed(result.alreadyViewed);
      setCredentialsOpen(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'خطا در دریافت اطلاعات ورود';
      toast.error(message);
    }
  };

  const copyToClipboard = (text: string, which: 'user' | 'pass') => {
    navigator.clipboard.writeText(text);
    setCopied(which);
    setTimeout(() => setCopied(null), 1500);
  };

  // ── عنوان نمایشی و URL ──────────────────────────────────────────────────
  const displayName  = site ? getSiteDisplayName(site) : '';
  const siteUrl      = site ? getSiteUrl(site) : '';
  const wpAdminUrl   = siteUrl ? `${siteUrl}/wp-admin` : '#';

  return (
    <Fragment>
      <Toaster />
      <Container>
        <Toolbar>
          <ToolbarHeading
            title="آمار سایت"
            description="نمای کلی وضعیت سایت و اطلاعات پایه"
          />
          <ToolbarActions>
            <Link href={siteId ? `/dashboard/sites/${siteId}/ai-site` : '/dashboard/sites'}>
              <Button variant="outline" className="gap-2">
                <Sparkles className="w-4 h-4" />
                سایت‌ساز AI
              </Button>
            </Link>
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
                    {/* یوزرنیم ادمین وردپرس - همیشه قابل مشاهده */}
                    {site.wpAdminUser && (
                      <p dir="ltr">
                        <span className="text-muted-foreground">WP Admin User: </span>
                        {site.wpAdminUser}
                      </p>
                    )}
                    {site.status === 'ACTIVE' && site.wpAdminUser && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-2 mt-2"
                        disabled={credentials.isPending}
                        onClick={handleShowCredentials}
                      >
                        <KeyRound className="w-4 h-4" />
                        نمایش اطلاعات ورود
                      </Button>
                    )}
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

              <CustomDomainCard siteId={site.id} />
            </>
          )}
        </div>
      </Container>

      {/* دیالوگ نمایش یک‌باره‌ی اطلاعات ورود */}
      <Dialog open={credentialsOpen} onOpenChange={setCredentialsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>اطلاعات ورود وردپرس</DialogTitle>
            <DialogDescription>
              {alreadyViewed
                ? 'رمز عبور قبلاً یک‌بار نمایش داده شده و دیگر قابل بازیابی نیست. در صورت فراموشی، باید از طریق وردپرس بازنشانی شود.'
                : 'این رمز عبور فقط همین یک‌بار نمایش داده می‌شود. حتماً همین الان آن را در جای امنی ذخیره کنید.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">نام کاربری</p>
              <div className="flex items-center gap-2">
                <code dir="ltr" className="flex-1 rounded-md border bg-muted px-3 py-2 text-sm">
                  {site?.wpAdminUser}
                </code>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => site?.wpAdminUser && copyToClipboard(site.wpAdminUser, 'user')}
                >
                  {copied === 'user' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            {revealedPassword && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">رمز عبور</p>
                <div className="flex items-center gap-2">
                  <code dir="ltr" className="flex-1 rounded-md border bg-muted px-3 py-2 text-sm">
                    {revealedPassword}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => copyToClipboard(revealedPassword, 'pass')}
                  >
                    {copied === 'pass' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => setCredentialsOpen(false)}>
              متوجه شدم، ذخیره کردم
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
