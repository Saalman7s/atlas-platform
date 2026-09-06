'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Check, ExternalLink, Loader2 } from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { Container } from '@atlas/ui';
import { Toolbar, ToolbarActions, ToolbarHeading } from '@/layouts/main/components/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Badge } from '@atlas/ui';
import { useSite, useSiteTemplates, useSiteBuilds, useCreateSiteBuild } from '@/hooks/useAPI';
import { getSiteUrl } from '@/lib/site-utils';

interface SiteTemplate {
  id: string;
  slug: string;
  name: string;
  businessTypes: string[];
  themeSlug: string;
  previewUrl: string | null;
}

interface AppliedStep {
  step: string;
  status: 'ok' | 'failed';
  detail?: string;
}

interface SiteBuild {
  id: string;
  templateId: string;
  status: 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED';
  appliedSteps: AppliedStep[];
  error: string | null;
  createdAt: string;
}

const statusLabel: Record<SiteBuild['status'], string> = {
  QUEUED: 'در صف',
  RUNNING: 'در حال ساخت',
  SUCCEEDED: 'موفق',
  FAILED: 'ناموفق',
};

const statusVariant: Record<SiteBuild['status'], 'secondary' | 'primary' | 'success' | 'destructive'> = {
  QUEUED: 'secondary',
  RUNNING: 'primary',
  SUCCEEDED: 'success',
  FAILED: 'destructive',
};

export default function SiteBuildPage() {
  const params = useParams<{ id: string }>();
  const siteId = params?.id || null;

  const { data: siteData } = useSite(siteId);
  const site = siteData?.site;

  const { data: templatesData, isLoading: templatesLoading } = useSiteTemplates();
  const templates: SiteTemplate[] = templatesData?.templates || [];

  const { data: buildsData } = useSiteBuilds(siteId);
  const builds: SiteBuild[] = buildsData?.builds || [];
  const latestBuild = builds[0];

  const createBuild = useCreateSiteBuild();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  const handleStartBuild = async (templateId: string) => {
    if (!siteId) return;
    try {
      setSelectedTemplateId(templateId);
      await createBuild.mutateAsync({ siteId, templateId });
      toast.success('ساخت سایت شروع شد — ممکن است چند دقیقه طول بکشد');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'خطا در شروع ساخت سایت';
      toast.error(message);
    } finally {
      setSelectedTemplateId(null);
    }
  };

  const isBuilding = latestBuild?.status === 'RUNNING' || latestBuild?.status === 'QUEUED';

  return (
    <Fragment>
      <Toaster />
      <Container>
        <Toolbar>
          <ToolbarHeading
            title="سایت‌ساز هوش مصنوعی"
            description="یک قالب انتخاب کن؛ سایت واقعی روی سرور ساخته می‌شود"
          />
          <ToolbarActions>
            <Link href={siteId ? `/dashboard/sites/${siteId}` : '/dashboard/sites'}>
              <Button variant="outline">بازگشت به سایت</Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-6">
          {latestBuild && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    {isBuilding && <Loader2 className="w-4 h-4 animate-spin" />}
                    آخرین ساخت
                  </span>
                  <Badge variant={statusVariant[latestBuild.status]}>{statusLabel[latestBuild.status]}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {latestBuild.status === 'SUCCEEDED' && site && (
                  <a href={getSiteUrl(site)} target="_blank" rel="noreferrer">
                    <Button variant="primary" className="gap-2">
                      <ExternalLink className="w-4 h-4" />
                      مشاهده سایت
                    </Button>
                  </a>
                )}
                {latestBuild.error && (
                  <p className="text-sm text-destructive">{latestBuild.error}</p>
                )}
                {latestBuild.appliedSteps?.length > 0 && (
                  <ul className="space-y-1 text-sm max-h-64 overflow-y-auto">
                    {latestBuild.appliedSteps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        {step.status === 'ok' ? (
                          <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                        ) : (
                          <span className="text-destructive flex-shrink-0">✕</span>
                        )}
                        <span dir="ltr" className="text-start">
                          {step.step}
                          {step.detail && <span className="text-muted-foreground"> — {step.detail}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          {templatesLoading ? (
            <p className="text-center text-muted-foreground">در حال بارگذاری قالب‌ها...</p>
          ) : templates.length === 0 ? (
            <p className="text-center text-muted-foreground">هنوز قالبی قابل‌دسترس نیست</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {templates.map((tpl) => (
                <Card key={tpl.id} className={selectedTemplateId === tpl.id ? 'ring-2 ring-primary' : ''}>
                  <CardHeader>
                    <CardTitle className="text-lg">{tpl.name}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1" dir="ltr">
                      {tpl.themeSlug}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-1">
                      {tpl.businessTypes.map((bt) => (
                        <Badge key={bt} variant="outline">
                          {bt}
                        </Badge>
                      ))}
                    </div>
                    <Button
                      onClick={() => handleStartBuild(tpl.id)}
                      disabled={createBuild.isPending || isBuilding}
                      className="w-full"
                    >
                      {createBuild.isPending && selectedTemplateId === tpl.id
                        ? 'در حال شروع...'
                        : isBuilding
                          ? 'ساخت دیگری در حال اجراست'
                          : 'شروع ساخت'}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </Container>
    </Fragment>
  );
}
