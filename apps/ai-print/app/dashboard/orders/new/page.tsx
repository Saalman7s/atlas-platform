'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { aippRequest } from '@/lib/aipp-client';
import type {
  AippOrderStatus,
  AippOrderSubmit,
  AippUploadResponse,
} from '@/lib/aipp-types';

const SERVICE_OPTIONS = [
  'portrait_retouch',
  'background_remove',
  'artistic_style',
  'photo_restore',
  'clothing_change',
  'poster_create',
] as const;

type PriorityType = 'NORMAL' | 'URGENT';

export default function NewOrderPage() {
  const [file, setFile] = useState<File | null>(null);
  const [inputFileId, setInputFileId] = useState('');
  const [services, setServices] = useState<string[]>(['portrait_retouch']);
  const [provider, setProvider] = useState('standard');
  const [priority, setPriority] = useState<PriorityType>('NORMAL');
  const [customPrompt, setCustomPrompt] = useState('');
  const [outputCount, setOutputCount] = useState(1);
  const [externalId, setExternalId] = useState('');
  const [orderId, setOrderId] = useState('');
  const [status, setStatus] = useState<AippOrderStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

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
      setInputFileId(data.inputFile.id);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'آپلود ناموفق بود');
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
          provider,
          priority,
          inputFileId,
        }),
      }),
    onSuccess: async (data) => {
      setOrderId(data.orderId);
      const currentStatus = await aippRequest<AippOrderStatus>(`orders/${data.orderId}`);
      setStatus(currentStatus);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'ثبت سفارش ناموفق بود');
    },
  });

  const refreshStatusMutation = useMutation({
    mutationFn: () => aippRequest<AippOrderStatus>(`orders/${orderId}`),
    onSuccess: (data) => setStatus(data),
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'دریافت وضعیت سفارش ناموفق بود');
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
      setError(err instanceof Error ? err.message : 'انتشار HQ ناموفق بود');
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
    <div className="space-y-6">
      <h1 className="text-xl font-bold">ثبت سفارش جدید</h1>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="mb-4 font-semibold">۱) آپلود تصویر ورودی</h2>
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <input
            type="file"
            accept="image/*"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="text-sm"
          />
          <button
            type="button"
            onClick={() => {
              setError(null);
              uploadMutation.mutate();
            }}
            disabled={uploadMutation.isPending || !file}
            className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {uploadMutation.isPending ? 'در حال آپلود...' : 'آپلود فایل'}
          </button>
        </div>
        {inputFileId && (
          <p className="mt-3 text-xs text-muted-foreground">
            inputFileId: <span className="font-mono">{inputFileId}</span>
          </p>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="mb-4 font-semibold">۲) تنظیم سفارش</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="text-muted-foreground">External ID</span>
            <input
              value={externalId}
              onChange={(event) => setExternalId(event.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2"
              placeholder="مثال: ORDER-1234"
            />
          </label>

          <label className="space-y-1 text-sm">
            <span className="text-muted-foreground">Provider</span>
            <select
              value={provider}
              onChange={(event) => setProvider(event.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2"
            >
              <option value="standard">standard</option>
              <option value="economic">economic</option>
              <option value="openai">openai</option>
              <option value="gemini">gemini</option>
              <option value="gapgpt">gapgpt</option>
            </select>
          </label>

          <label className="space-y-1 text-sm">
            <span className="text-muted-foreground">Priority</span>
            <select
              value={priority}
              onChange={(event) => setPriority(event.target.value as PriorityType)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2"
            >
              <option value="NORMAL">NORMAL</option>
              <option value="URGENT">URGENT</option>
            </select>
          </label>

          <label className="space-y-1 text-sm">
            <span className="text-muted-foreground">Output Count</span>
            <input
              type="number"
              min={1}
              max={10}
              value={outputCount}
              onChange={(event) => setOutputCount(Number(event.target.value))}
              className="w-full rounded-lg border border-border bg-background px-3 py-2"
            />
          </label>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-sm text-muted-foreground">Services</p>
          <div className="flex flex-wrap gap-2">
            {SERVICE_OPTIONS.map((service) => {
              const selected = services.includes(service);
              return (
                <button
                  key={service}
                  type="button"
                  onClick={() => toggleService(service)}
                  className={`rounded-full border px-3 py-1 text-xs ${
                    selected
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-background'
                  }`}
                >
                  {service}
                </button>
              );
            })}
          </div>
        </div>

        <label className="mt-4 block space-y-1 text-sm">
          <span className="text-muted-foreground">Custom Prompt</span>
          <textarea
            value={customPrompt}
            onChange={(event) => setCustomPrompt(event.target.value)}
            className="h-24 w-full rounded-lg border border-border bg-background px-3 py-2"
            placeholder="توضیحات سفارش"
          />
        </label>

        <button
          type="button"
          onClick={() => {
            setError(null);
            submitMutation.mutate();
          }}
          disabled={submitMutation.isPending || !inputFileId || services.length === 0}
          className="mt-4 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          {submitMutation.isPending ? 'در حال ثبت...' : 'ثبت سفارش'}
        </button>
      </div>

      {orderId && (
        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 font-semibold">۳) وضعیت سفارش</h2>
          <p className="text-sm">
            Order ID: <span className="font-mono text-xs">{orderId}</span>
          </p>
          <p className="mt-1 text-sm">
            Status: <span className="font-semibold">{status?.order.status ?? '-'}</span>
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => refreshStatusMutation.mutate()}
              disabled={refreshStatusMutation.isPending}
              className="rounded-lg border border-border px-3 py-2 text-sm"
            >
              بروزرسانی وضعیت
            </button>
            <button
              type="button"
              onClick={() => releaseMutation.mutate()}
              disabled={releaseMutation.isPending}
              className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
            >
              Release HQ
            </button>
          </div>

          <div className="mt-4 space-y-2">
            {(status?.order.files ?? []).map((fileItem) => (
              <a
                key={fileItem.id}
                href={fileItem.downloadUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
              >
                <span>{fileItem.type}</span>
                <span className="text-xs text-muted-foreground">{fileItem.mimeType}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
