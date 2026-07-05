'use client';

import { Fragment, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { Database, ExternalLink, RefreshCw } from 'lucide-react';
import { Container } from '@/components/common/container';
import {
  Toolbar, ToolbarActions, ToolbarHeading, ToolbarPageTitle, ToolbarDescription,
} from '@/partials/common/toolbar';
import { useSettings } from '@/providers/settings-provider';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

interface SiteOption {
  id: string;
  label: string;
}

interface SitesAPIResponse {
  success: boolean;
  sites: Array<{
    id: string;
    domain: string | null;
    subdomain: string;
    aaPanelSiteName: string | null;
    status: string;
  }>;
}

// آدرس proxy داخلی phpMyAdmin (از طریق Next.js)
const PMA_PROXY = '/api/db-manager';

export default function DbManagerPage() {
  const { settings } = useSettings();
  const searchParams = useSearchParams();
  const requestedSiteId = searchParams.get('siteId');

  const [siteOptions, setSiteOptions] = useState<SiteOption[]>([]);
  const [selectedSite, setSelectedSite] = useState<SiteOption | null>(null);
  const [isLoadingOptions, setIsLoading] = useState(true);
  const [isLoadingFrame, setIsLoadingFrame] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [iframeSrc, setIframeSrc] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setIsLoading(true);
      try {
        const res  = await fetch('/api/sites');
        const data: SitesAPIResponse = await res.json();
        if (!data.success) return;
        const options: SiteOption[] = data.sites.map((s) => ({
          id: s.id,
          label: s.domain ?? s.aaPanelSiteName ?? s.subdomain,
        }));
        setSiteOptions(options);
        const initial = requestedSiteId
          ? (options.find((o) => o.id === requestedSiteId) ?? options[0])
          : options[0];
        if (initial) setSelectedSite(initial);
      } catch {
        toast.error('خطا در بارگذاری لیست سایت‌ها');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [requestedSiteId]);

  /**
   * لاگین به phpMyAdmin:
   * 1. از API توکن می‌گیریم (server-side login انجام می‌شود و session cookie set می‌شود)
   * 2. iframe را به proxy هدایت می‌کنیم
   */
  const openPhpMyAdmin = useCallback(async (site: SiteOption) => {
    setIsLoadingFrame(true);
    setIsReady(false);
    setIframeSrc(null);
    try {
      const res  = await fetch('/api/db-manager/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: site.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'خطا در دریافت توکن');
      // توکن در cookie ست شده — iframe را به proxy هدایت می‌کنیم
      setIframeSrc(`${PMA_PROXY}/index.php`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'خطا');
      setIsLoadingFrame(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetching effect
    if (selectedSite) openPhpMyAdmin(selectedSite);
  }, [selectedSite, openPhpMyAdmin]);

  const handleRefresh = () => {
    if (selectedSite) openPhpMyAdmin(selectedSite);
  };

  return (
    <Fragment>
      {settings?.layout === 'main' && (
        <Container>
          <Toolbar>
            <ToolbarHeading>
              <ToolbarPageTitle />
              <ToolbarDescription>مدیریت دیتابیس MySQL سایت</ToolbarDescription>
            </ToolbarHeading>
            <ToolbarActions>
              {siteOptions.length > 0 && (
                <Select
                  value={selectedSite?.id ?? ''}
                  onValueChange={(val) => {
                    const opt = siteOptions.find((o) => o.id === val);
                    if (opt) setSelectedSite(opt);
                  }}
                  disabled={isLoadingOptions}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder={isLoadingOptions ? 'بارگذاری...' : 'انتخاب سایت'} />
                  </SelectTrigger>
                  <SelectContent>
                    {siteOptions.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {selectedSite && (
                <>
                  <Button variant="outline" onClick={handleRefresh} disabled={isLoadingFrame}>
                    <RefreshCw className="w-4 h-4" />بازخوانی
                  </Button>
                  <Button variant="outline" onClick={() => window.open(`${PMA_PROXY}/index.php`, '_blank')}>
                    <ExternalLink className="w-4 h-4" />باز در تب جدید
                  </Button>
                </>
              )}
            </ToolbarActions>
          </Toolbar>
        </Container>
      )}

      <Container>
        {!selectedSite || (!iframeSrc && !isLoadingFrame) ? (
          <Card>
            <div className="py-16 text-center text-muted-foreground">
              {isLoadingOptions ? 'در حال بارگذاری...' : 'ابتدا یک سایت انتخاب کنید.'}
            </div>
          </Card>
        ) : isLoadingFrame || (!isReady && iframeSrc) ? (
          <Card>
            <div className="py-16 text-center text-muted-foreground flex flex-col items-center gap-3">
              <Database className="w-8 h-8 animate-pulse" />
              <span>در حال اتصال به phpMyAdmin...</span>
            </div>
          </Card>
        ) : null}
        <Card className={`overflow-hidden p-0 ${!iframeSrc || isLoadingFrame ? 'hidden' : ''}`}>
          <iframe
            key={iframeSrc}
            src={iframeSrc ?? undefined}
            className="w-full border-0"
            style={{ height: 'calc(100vh - 180px)', minHeight: '600px' }}
            title="phpMyAdmin"
            onLoad={() => { setIsReady(true); setIsLoadingFrame(false); }}
          />
        </Card>
      </Container>
    </Fragment>
  );
}
