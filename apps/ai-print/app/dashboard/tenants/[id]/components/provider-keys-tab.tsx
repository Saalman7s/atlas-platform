// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/settings-* (pattern)
'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Eye, EyeOff, Plug, Trash2, Zap } from 'lucide-react';
import { PROVIDER_CATALOG } from '@/lib/provider-catalog';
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
import {
  upsertProviderConfig,
  deleteProviderConfig,
  testProviderConnection,
} from '../../actions/provider.actions';

interface Config {
  provider: string;
  apiKey: string;
  model: string | null;
  premiumModel: string | null;
  costUsdStandard: number | null;
  costUsdPremium: number | null;
  isEnabled: boolean;
}

interface Props {
  tenantId: string;
  configs: Config[];
}

export function ProviderKeysTab({ tenantId, configs }: Props) {
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [models, setModels] = useState<Record<string, string>>({});
  const [premiumModels, setPremiumModels] = useState<Record<string, string>>({});
  const [costsStandard, setCostsStandard] = useState<Record<string, string>>({});
  const [costsPremium, setCostsPremium] = useState<Record<string, string>>({});
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [testing, setTesting] = useState<Record<string, boolean>>({});
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const configMap = Object.fromEntries(configs.map((c) => [c.provider, c]));

  function handleSave(provider: string) {
    const apiKey = keys[provider]?.trim();
    if (!apiKey) {
      setErrors((prev) => ({ ...prev, [provider]: 'کلید API الزامی است' }));
      return;
    }
    setErrors((prev) => ({ ...prev, [provider]: '' }));

    startTransition(async () => {
      const existing = configMap[provider];
      const costStandardRaw = costsStandard[provider] ?? existing?.costUsdStandard?.toString() ?? '';
      const costPremiumRaw = costsPremium[provider] ?? existing?.costUsdPremium?.toString() ?? '';

      await upsertProviderConfig(
        tenantId,
        provider,
        apiKey,
        models[provider] || undefined,
        premiumModels[provider] || undefined,
        costStandardRaw ? Number(costStandardRaw) : undefined,
        costPremiumRaw ? Number(costPremiumRaw) : undefined,
      );
      setKeys((prev) => ({ ...prev, [provider]: '' }));
      setSaved((prev) => ({ ...prev, [provider]: true }));
      setTimeout(() => setSaved((prev) => ({ ...prev, [provider]: false })), 2000);
      router.refresh();
    });
  }

  async function handleTest(provider: string) {
    setTesting((prev) => ({ ...prev, [provider]: true }));
    try {
      const result = await testProviderConnection(tenantId, provider);
      if (result.ok) {
        toast.success(result.message || 'اتصال موفق بود');
      } else {
        toast.error(result.message || 'اتصال ناموفق بود');
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا در تست اتصال');
    } finally {
      setTesting((prev) => ({ ...prev, [provider]: false }));
    }
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      await deleteProviderConfig(tenantId, deleteTarget);
      setDeleteTarget(null);
      router.refresh();
    });
  }

  return (
    <>
      <div className="grid gap-5">
        {PROVIDER_CATALOG.map((entry) => {
          const existing = configMap[entry.id];
          const isKeyEntered = !!keys[entry.id]?.trim();

          return (
            <Card key={entry.id}>
              <CardHeader>
                <CardHeading>{entry.label}</CardHeading>
                <Badge
                  variant={existing?.isEnabled ? 'success' : 'secondary'}
                  className="ms-auto"
                >
                  {existing ? (existing.isEnabled ? 'کلید اختصاصی' : 'غیرفعال') : 'کلید پیش‌فرض'}
                </Badge>
              </CardHeader>

              <div className="space-y-4 px-7.5 pb-7.5">
                {existing && (
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-xs">
                    <Zap className="size-3.5 shrink-0 text-warning" />
                    <span className="text-muted-foreground">کلید فعلی: </span>
                    {/* apiKey از API همیشه masked است — مقدار خام هرگز برنمی‌گردد. */}
                    <code className="flex-1 truncate text-foreground" dir="ltr">
                      {existing.apiKey}
                    </code>
                  </div>
                )}

                {/* API Key */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">
                    {entry.apiKeyLabel}{existing ? ' — جایگزینی' : ''}
                  </label>
                  <div className="relative">
                    <Input
                      type={visible[entry.id] ? 'text' : 'password'}
                      value={keys[entry.id] ?? ''}
                      onChange={(e) =>
                        setKeys((prev) => ({ ...prev, [entry.id]: e.target.value }))
                      }
                      placeholder={entry.apiKeyPlaceholder}
                      dir="ltr"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setVisible((prev) => ({ ...prev, [entry.id]: !prev[entry.id] }))
                      }
                      className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {visible[entry.id] ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  {errors[entry.id] && (
                    <p className="text-xs text-destructive">{errors[entry.id]}</p>
                  )}
                </div>

                {/* Model selectors */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-foreground">
                      مدل استاندارد{' '}
                      <span className="text-xs text-muted-foreground">(اختیاری)</span>
                    </label>
                    <select
                      value={models[entry.id] ?? existing?.model ?? ''}
                      onChange={(e) =>
                        setModels((prev) => ({ ...prev, [entry.id]: e.target.value }))
                      }
                      className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      dir="ltr"
                    >
                      <option value="">— انتخاب مدل —</option>
                      {entry.models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}{m.description ? ` (${m.description})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-foreground">
                      مدل حرفه‌ای{' '}
                      <span className="text-xs text-muted-foreground">(premium)</span>
                    </label>
                    <select
                      value={premiumModels[entry.id] ?? existing?.premiumModel ?? ''}
                      onChange={(e) =>
                        setPremiumModels((prev) => ({ ...prev, [entry.id]: e.target.value }))
                      }
                      className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      dir="ltr"
                    >
                      <option value="">— انتخاب مدل —</option>
                      {entry.models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}{m.description ? ` (${m.description})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Cost per image (USD) — قیمت نهایی مشتری از همین × نرخ دلار محاسبه می‌شود */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-foreground">
                      هزینه‌ی دلاری هر تصویر — استاندارد{' '}
                      <span className="text-xs text-muted-foreground">(اختیاری)</span>
                    </label>
                    <Input
                      type="number"
                      step="0.001"
                      min="0"
                      value={costsStandard[entry.id] ?? existing?.costUsdStandard?.toString() ?? ''}
                      onChange={(e) =>
                        setCostsStandard((prev) => ({ ...prev, [entry.id]: e.target.value }))
                      }
                      placeholder="مثلا 0.04"
                      dir="ltr"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-foreground">
                      هزینه‌ی دلاری هر تصویر — حرفه‌ای{' '}
                      <span className="text-xs text-muted-foreground">(اختیاری)</span>
                    </label>
                    <Input
                      type="number"
                      step="0.001"
                      min="0"
                      value={costsPremium[entry.id] ?? existing?.costUsdPremium?.toString() ?? ''}
                      onChange={(e) =>
                        setCostsPremium((prev) => ({ ...prev, [entry.id]: e.target.value }))
                      }
                      placeholder="مثلا 0.19"
                      dir="ltr"
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  همان قیمتی که خود پرووایدر برای تولید یک تصویر با این مدل اعلام می‌کند؛
                  قیمت نهایی به مشتری از این هزینه × نرخ دلار محاسبه می‌شود.
                </p>

                <div className="flex justify-between gap-2">
                  <div className="flex gap-2">
                    {existing && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(entry.id)}
                        disabled={isPending}
                      >
                        <Trash2 className="me-1.5 size-3.5 text-destructive" />
                        حذف کلید
                      </Button>
                    )}
                    {existing && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTest(entry.id)}
                        disabled={isPending || testing[entry.id]}
                      >
                        <Plug className="me-1.5 size-3.5" />
                        {testing[entry.id] ? 'در حال تست...' : 'تست اتصال'}
                      </Button>
                    )}
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    className="ms-auto"
                    onClick={() => handleSave(entry.id)}
                    disabled={isPending || !isKeyEntered}
                  >
                    {saved[entry.id] ? 'ذخیره شد ✓' : existing ? 'بروزرسانی' : 'ذخیره'}
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف کلید Provider</AlertDialogTitle>
            <AlertDialogDescription>
              کلید اختصاصی حذف می‌شود و سیستم از کلید پیش‌فرض استفاده خواهد کرد.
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
