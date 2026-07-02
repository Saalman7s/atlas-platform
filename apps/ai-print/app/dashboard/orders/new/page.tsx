// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-inventory/ (pattern)
'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { aippRequest } from '@/lib/aipp-client';
import type {
  AippOrderStatus,
  AippOrderSubmit,
  AippUploadResponse,
} from '@/lib/aipp-types';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading, ToolbarActions } from '@/components/layout/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { KeenIcon } from '@/components/ui/keenicons';

const SERVICE_OPTIONS = [
  'portrait_retouch',
  'background_remove',
  'artistic_style',
  'photo_restore',
  'clothing_change',
  'poster_create',
] as const;

type PriorityType = 'NORMAL' | 'URGENT';
type ModelTierType = 'standard' | 'premium';

export default function NewOrderPage() {
  const [file, setFile] = useState<File | null>(null);
  const [inputFileId, setInputFileId] = useState('');
  const [services, setServices] = useState<string[]>(['portrait_retouch']);
  const [provider, setProvider] = useState('');
  const [modelTier, setModelTier] = useState<ModelTierType>('standard');
  const [priority, setPriority] = useState<PriorityType>('NORMAL');
  const [customPrompt, setCustomPrompt] = useState('');
  const [outputCount, setOutputCount] = useState(1);
  const [externalId, setExternalId] = useState('');
  const [orderId, setOrderId] = useState('');
  const [status, setStatus] = useState<AippOrderStatus | null>(null);

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) {
        throw new Error('ابتدا فایل تصویر را انتخاب کنید.');
      }

      const form = new FormData();
      form.append('file', file);
      return aippRequest<AippUploadResponse>('orders/upload', {
        method: 'POST',
        body: form,
      });
    },
    onSuccess: (data) => {
      setInputFileId(data.data.inputFile.id);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'آپلود ناموفق بود');
    },
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      aippRequest<AippOrderSubmit>('orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          externalId: externalId || undefined,
          services,
          customPrompt: customPrompt || undefined,
          outputCount,
          provider: provider || undefined,
          modelTier,
          priority,
          inputFileId,
        }),
      }),
    onSuccess: async (data) => {
      setOrderId(data.data.orderId);
      const currentStatus = await aippRequest<AippOrderStatus>(`orders/${data.data.orderId}`);
      setStatus(currentStatus);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'ثبت سفارش ناموفق بود');
    },
  });

  const refreshStatusMutation = useMutation({
    mutationFn: () => aippRequest<AippOrderStatus>(`orders/${orderId}`),
    onSuccess: (data) => setStatus(data),
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'دریافت وضعیت سفارش ناموفق بود');
    },
  });

  const releaseMutation = useMutation({
    mutationFn: () => aippRequest<{ success: boolean; status: string }>(`orders/${orderId}/release`, {
      method: 'POST',
    }),
    onSuccess: async () => {
      const currentStatus = await aippRequest<AippOrderStatus>(`orders/${orderId}`);
      setStatus(currentStatus);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'انتشار HQ ناموفق بود');
    },
  });

  function toggleService(service: string) {
    setServices((previous) => {
      if (previous.includes(service)) {
        return previous.filter((item) => item !== service);
      }
      return [...previous, service];
    });
  }

  return (
    <>
      <Toolbar>
        <ToolbarHeading title="ثبت سفارش جدید" />
        <ToolbarActions />
      </Toolbar>

      <Container className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>۱) آپلود تصویر ورودی</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <Input
                type="file"
                accept="image/*"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
              <Button
                type="button"
                variant="primary"
                onClick={() => uploadMutation.mutate()}
                disabled={uploadMutation.isPending || !file}
              >
                {uploadMutation.isPending ? 'در حال آپلود...' : 'آپلود فایل'}
              </Button>
            </div>
            {inputFileId && (
              <p className="mt-3 text-xs text-muted-foreground">
                inputFileId: <span className="font-mono">{inputFileId}</span>
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>۲) تنظیم سفارش</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span className="text-muted-foreground">External ID</span>
                <Input
                  value={externalId}
                  onChange={(event) => setExternalId(event.target.value)}
                  placeholder="مثال: ORDER-1234"
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="text-muted-foreground">Provider</span>
                <Select value={provider || 'default'} onValueChange={(value) => setProvider(value === 'default' ? '' : value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">پیش‌فرض تننت</SelectItem>
                    <SelectItem value="openai">openai</SelectItem>
                    <SelectItem value="gemini">gemini</SelectItem>
                    <SelectItem value="gapgpt">gapgpt</SelectItem>
                  </SelectContent>
                </Select>
              </label>

              <label className="space-y-1 text-sm">
                <span className="text-muted-foreground">سطح ویرایش</span>
                <Select value={modelTier} onValueChange={(value) => setModelTier(value as ModelTierType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">ساده</SelectItem>
                    <SelectItem value="premium">حرفه‌ای</SelectItem>
                  </SelectContent>
                </Select>
              </label>

              <label className="space-y-1 text-sm">
                <span className="text-muted-foreground">Priority</span>
                <Select value={priority} onValueChange={(value) => setPriority(value as PriorityType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NORMAL">NORMAL</SelectItem>
                    <SelectItem value="URGENT">URGENT</SelectItem>
                  </SelectContent>
                </Select>
              </label>

              <label className="space-y-1 text-sm">
                <span className="text-muted-foreground">Output Count</span>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={outputCount}
                  onChange={(event) => setOutputCount(Number(event.target.value))}
                />
              </label>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-sm text-muted-foreground">Services</p>
              <div className="flex flex-wrap gap-2">
                {SERVICE_OPTIONS.map((service) => {
                  const selected = services.includes(service);
                  return (
                    <Button
                      key={service}
                      type="button"
                      size="sm"
                      variant={selected ? 'primary' : 'outline'}
                      onClick={() => toggleService(service)}
                    >
                      {service}
                    </Button>
                  );
                })}
              </div>
            </div>

            <label className="mt-4 block space-y-1 text-sm">
              <span className="text-muted-foreground">Custom Prompt</span>
              <Textarea
                value={customPrompt}
                onChange={(event) => setCustomPrompt(event.target.value)}
                className="h-24"
                placeholder="توضیحات سفارش"
              />
            </label>

            <Button
              type="button"
              variant="primary"
              className="mt-4"
              onClick={() => submitMutation.mutate()}
              disabled={submitMutation.isPending || !inputFileId || services.length === 0}
            >
              {submitMutation.isPending ? 'در حال ثبت...' : 'ثبت سفارش'}
            </Button>
          </CardContent>
        </Card>

        {orderId && (
          <Card>
            <CardHeader>
              <CardTitle>۳) وضعیت سفارش</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                Order ID: <span className="font-mono text-xs">{orderId}</span>
              </p>
              <p className="mt-1 text-sm">
                Status: <span className="font-semibold">{status?.data.order.status ?? '-'}</span>
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => refreshStatusMutation.mutate()}
                  disabled={refreshStatusMutation.isPending}
                >
                  بروزرسانی وضعیت
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => releaseMutation.mutate()}
                  disabled={releaseMutation.isPending}
                >
                  Release HQ
                </Button>
              </div>

              <div className="mt-4 space-y-2">
                {(status?.data.order.files ?? []).map((fileItem) => (
                  <a
                    key={fileItem.id}
                    href={fileItem.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
                  >
                    <span className="flex items-center gap-2">
                      <KeenIcon icon="file" className="text-base" />
                      {fileItem.type}
                    </span>
                    <span className="text-xs text-muted-foreground">{fileItem.mimeType}</span>
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </Container>
    </>
  );
}
