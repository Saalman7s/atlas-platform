// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-inventory/components/product-form-sheet.tsx (pattern)
'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { createTenant } from '../actions/tenant.actions';

const schema = z.object({
  name: z.string().min(2, 'نام حداقل ۲ کاراکتر'),
  slug: z.string().min(2, 'Slug حداقل ۲ کاراکتر').regex(/^[a-z0-9-]+$/, 'فقط حروف کوچک، عدد و خط تیره'),
  webhookUrl: z.string().url('آدرس معتبر وارد کنید').optional().or(z.literal('')),
});
type FormValues = z.infer<typeof schema>;

export function TenantAddDialog() {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{ apiToken: string; webhookSecret: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', slug: '', webhookUrl: '' },
  });

  function handleNameChange(name: string) {
    form.setValue('name', name);
    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    form.setValue('slug', slug);
  }

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  function onSubmit(values: FormValues) {
    setError(null);
    startTransition(async () => {
      try {
        const res = await createTenant({
          name: values.name,
          slug: values.slug,
          webhookUrl: values.webhookUrl || undefined,
        });
        setResult({ apiToken: res.apiToken, webhookSecret: res.webhookSecret });
        form.reset();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'خطا در ایجاد tenant');
      }
    });
  }

  function handleClose() {
    setOpen(false);
    setResult(null);
    setError(null);
    if (result) router.refresh();
  }

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        <Plus className="size-4 me-1.5" />
        افزودن Tenant
      </Button>

      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{result ? 'Tenant ایجاد شد' : 'افزودن Tenant جدید'}</DialogTitle>
          </DialogHeader>

          {result ? (
            <DialogBody className="space-y-4">
              <Alert variant="info">
                <AlertTitle>این مقادیر را ذخیره کنید — دیگر نمایش داده نخواهند شد.</AlertTitle>
              </Alert>
              {[
                { label: 'API Token', value: result.apiToken, key: 'token' },
                { label: 'Webhook Secret', value: result.webhookSecret, key: 'secret' },
              ].map(({ label, value, key }) => (
                <div key={key} className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">{label}</p>
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2">
                    <code className="flex-1 truncate text-xs text-foreground">{value}</code>
                    <button
                      onClick={() => copyToClipboard(value, key)}
                      className="shrink-0 text-muted-foreground hover:text-foreground"
                    >
                      {copied === key ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </DialogBody>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)}>
                <DialogBody className="space-y-4">
                  {error && (
                    <Alert variant="destructive">
                      <AlertTitle>{error}</AlertTitle>
                    </Alert>
                  )}
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>نام Tenant</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="مثال: فروشگاه چاپیکا"
                            onChange={(e) => handleNameChange(e.target.value)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="slug"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Slug</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="chaapica" dir="ltr" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="webhookUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Webhook URL <span className="text-muted-foreground">(اختیاری)</span></FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="https://example.com/wp-json/aipp/v1/webhook" dir="ltr" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </DialogBody>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={handleClose}>لغو</Button>
                  <Button type="submit" variant="primary" disabled={isPending}>
                    {isPending ? 'در حال ایجاد...' : 'ایجاد'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          )}

          {result && (
            <DialogFooter>
              <Button variant="primary" onClick={handleClose}>بستن</Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
