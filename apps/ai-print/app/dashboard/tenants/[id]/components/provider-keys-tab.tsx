// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/settings-* (pattern)
'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Trash2, Zap } from 'lucide-react';
import { ProviderType } from '@prisma/ai-print-client';
import { Card, CardHeader, CardHeading } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { upsertProviderConfig, deleteProviderConfig } from '../../actions/provider.actions';

const PROVIDERS: { type: ProviderType; label: string; placeholder: string }[] = [
  { type: 'OPENAI', label: 'OpenAI', placeholder: 'sk-...' },
  { type: 'GAPGPT', label: 'GapGPT', placeholder: 'کلید API' },
  { type: 'GEMINI', label: 'Google Gemini', placeholder: 'AIza...' },
  { type: 'STABILITY', label: 'Stability AI', placeholder: 'sk-...' },
];

interface Config {
  provider: ProviderType;
  apiKey: string;
  model: string | null;
  premiumModel: string | null;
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
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<ProviderType | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const configMap = Object.fromEntries(configs.map((c) => [c.provider, c]));

  function handleSave(provider: ProviderType) {
    const apiKey = keys[provider]?.trim();
    if (!apiKey) {
      setErrors((prev) => ({ ...prev, [provider]: 'کلید API الزامی است' }));
      return;
    }
    setErrors((prev) => ({ ...prev, [provider]: '' }));

    startTransition(async () => {
      await upsertProviderConfig(tenantId, provider, apiKey, models[provider], premiumModels[provider]);
      setKeys((prev) => ({ ...prev, [provider]: '' }));
      setSaved((prev) => ({ ...prev, [provider]: true }));
      setTimeout(() => setSaved((prev) => ({ ...prev, [provider]: false })), 2000);
      router.refresh();
    });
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
        {PROVIDERS.map(({ type, label, placeholder }) => {
          const existing = configMap[type];
          const isKeyEntered = !!keys[type]?.trim();

          return (
            <Card key={type}>
              <CardHeader>
                <CardHeading>{label}</CardHeading>
                <Badge variant={existing?.isEnabled ? 'success' : 'secondary'} className="ms-auto">
                  {existing ? (existing.isEnabled ? 'کلید اختصاصی' : 'غیرفعال') : 'کلید پیش‌فرض'}
                </Badge>
              </CardHeader>
              <div className="space-y-4 px-7.5 pb-7.5">
                {existing && (
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-xs">
                    <Zap className="size-3.5 shrink-0 text-warning" />
                    <span className="text-muted-foreground">کلید فعلی: </span>
                    <code className="flex-1 truncate text-foreground" dir="ltr">
                      {existing.apiKey.slice(0, 8)}{'*'.repeat(16)}{existing.apiKey.slice(-4)}
                    </code>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">
                    {existing ? 'جایگزینی کلید' : 'کلید API'}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        type={visible[type] ? 'text' : 'password'}
                        value={keys[type] ?? ''}
                        onChange={(e) => setKeys((prev) => ({ ...prev, [type]: e.target.value }))}
                        placeholder={placeholder}
                        dir="ltr"
                      />
                      <button
                        type="button"
                        onClick={() => setVisible((prev) => ({ ...prev, [type]: !prev[type] }))}
                        className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {visible[type] ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>
                  {errors[type] && <p className="text-xs text-destructive">{errors[type]}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-foreground">
                      مدل استاندارد <span className="text-muted-foreground text-xs">(اختیاری)</span>
                    </label>
                    <Input
                      value={models[type] ?? existing?.model ?? ''}
                      onChange={(e) => setModels((prev) => ({ ...prev, [type]: e.target.value }))}
                      placeholder="gpt-4o-mini"
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-foreground">
                      مدل حرفه‌ای <span className="text-muted-foreground text-xs">(premium)</span>
                    </label>
                    <Input
                      value={premiumModels[type] ?? existing?.premiumModel ?? ''}
                      onChange={(e) => setPremiumModels((prev) => ({ ...prev, [type]: e.target.value }))}
                      placeholder="gpt-4o"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="flex justify-between">
                  {existing && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteTarget(type)}
                      disabled={isPending}
                    >
                      <Trash2 className="me-1.5 size-3.5 text-destructive" />
                      حذف کلید
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    size="sm"
                    className="ms-auto"
                    onClick={() => handleSave(type)}
                    disabled={isPending || !isKeyEntered}
                  >
                    {saved[type] ? 'ذخیره شد ✓' : existing ? 'بروزرسانی' : 'ذخیره'}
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
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
