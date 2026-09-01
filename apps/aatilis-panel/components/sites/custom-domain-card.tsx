'use client';

import { useState } from 'react';
import { Globe, Loader2, CheckCircle2, XCircle, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Input } from '@atlas/ui';
import { Badge } from '@atlas/ui';
import {
  useCustomDomainConnection,
  useStartCustomDomain,
  type CdnStatus,
} from '@/hooks/useAPI';

const STEP_ORDER: CdnStatus[] = [
  'CDN_REGISTERED',
  'CDN_ACTIVE',
  'ORIGIN_CONFIGURED',
  'LIVE',
];

const STEP_LABEL: Record<CdnStatus, string> = {
  NOT_CONNECTED: 'شروع نشده',
  CDN_REGISTERED: 'ثبت در CDN آروان‌کلود',
  CDN_ACTIVE: 'تأیید DNS',
  ORIGIN_CONFIGURED: 'تنظیم خودکار سرور و امنیت',
  LIVE: 'اتصال کامل',
  FAILED: 'خطا',
};

function statusBadge(status: CdnStatus) {
  if (status === 'LIVE') {
    return (
      <Badge variant="success" className="gap-1">
        <CheckCircle2 className="w-3 h-3" /> فعال
      </Badge>
    );
  }
  if (status === 'FAILED') {
    return (
      <Badge variant="destructive" className="gap-1">
        <XCircle className="w-3 h-3" /> خطا
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="gap-1">
      <Loader2 className="w-3 h-3 animate-spin" /> در حال پیگیری
    </Badge>
  );
}

export function CustomDomainCard({ siteId }: { siteId: string }) {
  const { data, isLoading } = useCustomDomainConnection(siteId);
  const start = useStartCustomDomain(siteId);
  const [domainInput, setDomainInput] = useState('');
  const [copiedNs, setCopiedNs] = useState<number | null>(null);

  const connection = data?.connection ?? null;

  const handleStart = async () => {
    const domain = domainInput.trim().toLowerCase();
    if (!domain) return;
    try {
      await start.mutateAsync(domain);
      toast.success('اتصال دامنه شروع شد');
      setDomainInput('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'خطا در شروع اتصال دامنه';
      toast.error(message);
    }
  };

  const copyNs = (ns: string, i: number) => {
    navigator.clipboard.writeText(ns);
    setCopiedNs(i);
    setTimeout(() => setCopiedNs(null), 1500);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="w-5 h-5" />
          دامنه اختصاصی
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {isLoading ? (
          <p className="text-muted-foreground">در حال بارگذاری...</p>
        ) : !connection ? (
          <>
            <p className="text-muted-foreground">
              به‌جای زیردامنه‌ی uzify.ir، سایت‌تان را روی دامنه‌ی اختصاصی خودتان
              نمایش دهید. دامنه باید قبلاً خریداری شده باشد.
            </p>
            <div className="flex gap-2">
              <Input
                dir="ltr"
                placeholder="example.com"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                disabled={start.isPending}
              />
              <Button onClick={handleStart} disabled={start.isPending || !domainInput.trim()}>
                {start.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'شروع اتصال'}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span dir="ltr" className="font-medium">{connection.domain}</span>
              {statusBadge(connection.cdnStatus)}
            </div>

            {connection.cdnStatus !== 'LIVE' && connection.cdnStatus !== 'FAILED' && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {STEP_ORDER.map((step, i) => {
                  const currentIdx = STEP_ORDER.indexOf(connection.cdnStatus);
                  const reached = i <= currentIdx;
                  return (
                    <span key={step} className={reached ? 'text-primary font-medium' : ''}>
                      {STEP_LABEL[step]}
                      {i < STEP_ORDER.length - 1 && <span className="mx-1">←</span>}
                    </span>
                  );
                })}
              </div>
            )}

            {connection.cdnStatus === 'CDN_REGISTERED' && connection.nsRecords && (
              <div className="rounded-lg border bg-muted/50 p-3 space-y-2">
                <p className="text-xs">
                  برای فعال‌سازی، نیم‌سرورهای (Nameserver) دامنه‌ی خود را نزد ثبت‌کننده‌ی
                  دامنه‌تان به مقادیر زیر تغییر دهید:
                </p>
                {connection.nsRecords.map((ns, i) => (
                  <div key={ns} className="flex items-center gap-2">
                    <code dir="ltr" className="flex-1 rounded border bg-background px-2 py-1 text-xs">
                      {ns}
                    </code>
                    <Button type="button" variant="outline" size="icon" onClick={() => copyNs(ns, i)}>
                      {copiedNs === i ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    </Button>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">
                  اعمال این تغییر ممکن است چند ساعت طول بکشد؛ وضعیت به‌صورت خودکار بررسی می‌شود.
                </p>
              </div>
            )}

            {connection.cdnStatus === 'LIVE' && (
              <p className="text-xs text-muted-foreground">
                سایت شما اکنون از طریق{' '}
                <a
                  href={`https://${connection.domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline-offset-4 hover:underline"
                  dir="ltr"
                >
                  {connection.domain}
                </a>{' '}
                در دسترس است.
              </p>
            )}

            {connection.cdnStatus === 'FAILED' && (
              <div className="space-y-2">
                {connection.cdnFailureReason && (
                  <p className="text-xs text-destructive">{connection.cdnFailureReason}</p>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={start.isPending}
                  onClick={async () => {
                    try {
                      await start.mutateAsync(connection.domain);
                      toast.success('تلاش مجدد شروع شد');
                    } catch (err) {
                      const message = err instanceof Error ? err.message : 'خطا در تلاش مجدد';
                      toast.error(message);
                    }
                  }}
                >
                  {start.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'تلاش مجدد'}
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
