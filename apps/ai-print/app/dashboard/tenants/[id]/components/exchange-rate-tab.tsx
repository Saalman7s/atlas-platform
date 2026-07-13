// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/settings-* (pattern)
'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ChevronDown, ChevronUp, Eye, EyeOff, Plug, Trash2, Zap } from 'lucide-react';
import { Card, CardHeader, CardHeading } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Input } from '@atlas/ui';
import { Badge } from '@atlas/ui';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@atlas/ui';
import type { AippExchangeRateConfig } from '@/lib/aipp-types';
import {
  upsertExchangeRateConfig,
  deleteExchangeRateConfig,
  testExchangeRateConnection,
} from '../../actions/exchange-rate.actions';

interface Props {
  tenantId: string;
  config: AippExchangeRateConfig;
}

export function ExchangeRateTab({ tenantId, config }: Props) {
  const isConfigured = !!config.apiUrl;
  const [apiUrl, setApiUrl] = useState(config.apiUrl ?? '');
  const [apiKey, setApiKey] = useState('');
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [jsonPath, setJsonPath] = useState(config.jsonPath ?? '');
  const [advancedOpen, setAdvancedOpen] = useState(!!config.apiHeader);
  const [apiHeader, setApiHeader] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSave() {
    if (!apiUrl.trim()) {
      setError('آدرس API الزامی است');
      return;
    }
    setError('');

    startTransition(async () => {
      await upsertExchangeRateConfig(
        tenantId,
        apiUrl.trim(),
        apiKey.trim() || undefined,
        jsonPath.trim() || undefined,
        apiHeader.trim() || undefined,
      );
      setApiKey('');
      setApiHeader('');
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      router.refresh();
    });
  }

  async function handleTest() {
    if (!apiUrl.trim()) {
      setError('آدرس API الزامی است');
      return;
    }
    setError('');
    setTesting(true);
    try {
      const result = await testExchangeRateConnection(
        tenantId,
        apiUrl.trim(),
        apiKey.trim() || undefined,
        jsonPath.trim() || undefined,
        apiHeader.trim() || undefined,
      );
      if (result.ok) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا در تست اتصال');
    } finally {
      setTesting(false);
    }
  }

  function handleDelete() {
    startTransition(async () => {
      await deleteExchangeRateConfig(tenantId);
      setDeleteOpen(false);
      setApiUrl('');
      setApiKey('');
      setApiHeader('');
      setJsonPath('');
      router.refresh();
    });
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardHeading>نرخ ارز اختصاصی (USD → تومان)</CardHeading>
          <Badge variant={isConfigured ? 'success' : 'secondary'} className="ms-auto">
            {isConfigured ? 'API اختصاصی' : 'استفاده از تنظیمات عمومی'}
          </Badge>
        </CardHeader>

        <div className="space-y-4 px-7.5 pb-7.5">
          <p className="text-xs text-muted-foreground">
            در صورت تنظیم، نرخ دلار این tenant به‌صورت خودکار (۳ بار در روز) از این API
            گرفته می‌شود؛ در غیر این صورت از نرخ سراسری پلتفرم (env) استفاده خواهد شد.
          </p>

          {config.currentRateToman && (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-xs">
              <Zap className="size-3.5 shrink-0 text-warning" />
              <span className="text-muted-foreground">نرخ فعلی: </span>
              <code className="flex-1 text-foreground" dir="ltr">
                {config.currentRateToman.toLocaleString('fa-IR')} تومان
              </code>
              {config.currentRateUpdatedAt && (
                <span className="text-muted-foreground">
                  {new Date(config.currentRateUpdatedAt).toLocaleString('fa-IR')}
                </span>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">آدرس API</label>
            <Input
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder="https://api.nerkh.io/v1/prices/json/currency/USD"
              dir="ltr"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              کلید API{config.apiKey ? ' — جایگزینی' : ''}
            </label>
            {config.apiKey && (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-xs">
                <span className="text-muted-foreground">کلید فعلی: </span>
                <code className="flex-1 truncate text-foreground" dir="ltr">
                  {config.apiKey}
                </code>
              </div>
            )}
            <div className="relative">
              <Input
                type={apiKeyVisible ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="مثلا: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                dir="ltr"
              />
              <button
                type="button"
                onClick={() => setApiKeyVisible((v) => !v)}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {apiKeyVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              به‌صورت هدر <code dir="ltr">Authorization: Bearer</code> برای این tenant ارسال می‌شود.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              مسیر مقدار نرخ در پاسخ JSON{' '}
              <span className="text-xs text-muted-foreground">(اختیاری)</span>
            </label>
            <Input
              value={jsonPath}
              onChange={(e) => setJsonPath(e.target.value)}
              placeholder="data.prices.USD.current"
              dir="ltr"
            />
          </div>

          <div>
            <button
              type="button"
              onClick={() => setAdvancedOpen((v) => !v)}
              className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              {advancedOpen ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
              تنظیمات پیشرفته — هدر سفارشی (برای APIهایی که از Bearer token استفاده نمی‌کنند)
            </button>
            {advancedOpen && (
              <div className="mt-2 space-y-1.5">
                {config.apiHeader && (
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-xs">
                    <span className="text-muted-foreground">هدر فعلی: </span>
                    <code className="flex-1 truncate text-foreground" dir="ltr">
                      {config.apiHeader}
                    </code>
                  </div>
                )}
                <Input
                  value={apiHeader}
                  onChange={(e) => setApiHeader(e.target.value)}
                  placeholder="x-api-key: xxxxxxxx"
                  dir="ltr"
                />
                <p className="text-xs text-muted-foreground">
                  در صورت پر بودن، به‌جای کلید API بالا استفاده می‌شود.
                </p>
              </div>
            )}
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="flex justify-between gap-2">
            <div className="flex gap-2">
              {isConfigured && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDeleteOpen(true)}
                  disabled={isPending}
                >
                  <Trash2 className="me-1.5 size-3.5 text-destructive" />
                  حذف تنظیمات
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleTest}
                disabled={isPending || testing || !apiUrl.trim()}
              >
                <Plug className="me-1.5 size-3.5" />
                {testing ? 'در حال تست...' : 'تست اتصال'}
              </Button>
            </div>
            <Button
              variant="primary"
              size="sm"
              className="ms-auto"
              onClick={handleSave}
              disabled={isPending || !apiUrl.trim()}
            >
              {saved ? 'ذخیره شد ✓' : isConfigured ? 'بروزرسانی' : 'ذخیره'}
            </Button>
          </div>
        </div>
      </Card>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف تنظیمات نرخ ارز اختصاصی</AlertDialogTitle>
            <AlertDialogDescription>
              تنظیمات اختصاصی این tenant حذف می‌شود و سیستم از نرخ سراسری پلتفرم استفاده خواهد کرد.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>لغو</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90"
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
