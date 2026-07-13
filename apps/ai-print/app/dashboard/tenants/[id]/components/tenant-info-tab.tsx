// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/settings-* (pattern)
'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Check, RotateCcw } from 'lucide-react';
import { PROVIDER_CATALOG } from '@/lib/provider-catalog';
import { Card, CardHeader, CardHeading } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Input } from '@atlas/ui';
import { Alert, AlertTitle } from '@atlas/ui';
import { updateTenant, rotateTenantToken } from '../../actions/tenant.actions';

interface Props {
  tenant: {
    id: string;
    name: string;
    slug: string;
    apiToken: string;
    webhookUrl: string | null;
    webhookSecret: string;
    defaultProvider: string;
    marginPercent: number | null;
    isActive: boolean;
    _count: { orders: number };
  };
}

export function TenantInfoTab({ tenant }: Props) {
  const [name, setName] = useState(tenant.name);
  const [webhookUrl, setWebhookUrl] = useState(tenant.webhookUrl ?? '');
  const [defaultProvider, setDefaultProvider] = useState(tenant.defaultProvider);
  const [marginPercent, setMarginPercent] = useState(tenant.marginPercent?.toString() ?? '');
  const [newToken, setNewToken] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  function handleSave() {
    startTransition(async () => {
      await updateTenant(tenant.id, {
        name,
        webhookUrl: webhookUrl || undefined,
        defaultProvider,
        marginPercent: marginPercent.trim() === '' ? null : Number(marginPercent),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      router.refresh();
    });
  }

  function handleRotate() {
    startTransition(async () => {
      const res = await rotateTenantToken(tenant.id);
      setNewToken(res.apiToken);
    });
  }

  const tokenDisplay = newToken ?? tenant.apiToken;
  const maskedToken = `${tokenDisplay.slice(0, 8)}${'*'.repeat(16)}${tokenDisplay.slice(-6)}`;

  return (
    <div className="grid gap-5">
      {newToken && (
        <Alert variant="info">
          <AlertTitle>Token جدید تولید شد — همین الان کپی و ذخیره کنید.</AlertTitle>
        </Alert>
      )}

      <Card>
        <CardHeader><CardHeading>اطلاعات پایه</CardHeading></CardHeader>
        <div className="space-y-4 px-7.5 pb-7.5">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">نام</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Slug</label>
            <Input value={tenant.slug} disabled dir="ltr" className="text-muted-foreground" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Webhook URL</label>
            <Input
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              dir="ltr"
              placeholder="https://example.com/wp-json/aipp/v1/webhook"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Provider پیش‌فرض</label>
            <select
              value={defaultProvider}
              onChange={(e) => setDefaultProvider(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              dir="ltr"
            >
              {PROVIDER_CATALOG.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              سفارشات این tenant به این provider ارسال می‌شوند مگر اینکه از WooCommerce override شود.
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              درصد حاشیه سود{' '}
              <span className="text-xs text-muted-foreground">(اختیاری)</span>
            </label>
            <Input
              type="number"
              step="1"
              min="0"
              value={marginPercent}
              onChange={(e) => setMarginPercent(e.target.value)}
              placeholder="مثلا 30"
              dir="ltr"
            />
            <p className="text-xs text-muted-foreground">
              خالی بگذارید تا مقدار پیش‌فرض سراسری پلتفرم استفاده شود. قیمت نهایی مشتری =
              هزینه‌ی دلاری هر تصویر × نرخ دلار × (۱ + این درصد).
            </p>
          </div>
          <div className="flex justify-end">
            <Button variant="primary" onClick={handleSave} disabled={isPending}>
              {saved ? 'ذخیره شد ✓' : 'ذخیره تغییرات'}
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader><CardHeading>اعتبارنامه‌ها</CardHeading></CardHeader>
        <div className="space-y-4 px-7.5 pb-7.5">
          {[
            { label: 'API Token', value: tokenDisplay, display: newToken ? tokenDisplay : maskedToken, key: 'token' },
            { label: 'Webhook Secret', value: tenant.webhookSecret, display: `${tenant.webhookSecret.slice(0, 8)}${'*'.repeat(20)}`, key: 'secret' },
          ].map(({ label, value, display, key }) => (
            <div key={key} className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">{label}</label>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2">
                <code className="flex-1 truncate text-xs text-foreground" dir="ltr">{display}</code>
                <button onClick={() => copy(value, key)} className="shrink-0 text-muted-foreground hover:text-foreground">
                  {copied === key ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                </button>
              </div>
            </div>
          ))}

          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={handleRotate} disabled={isPending}>
              <RotateCcw className="me-1.5 size-3.5" />
              تجدید API Token
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader><CardHeading>آمار</CardHeading></CardHeader>
        <div className="px-7.5 pb-7.5">
          <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
            <span className="text-sm text-muted-foreground">تعداد سفارشات</span>
            <span className="font-semibold text-foreground">{tenant._count.orders}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
