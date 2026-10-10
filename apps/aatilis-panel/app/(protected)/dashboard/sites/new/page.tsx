'use client';

import { Fragment } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast, Toaster } from 'sonner';
import Link from 'next/link';
import { ArrowRight, Globe } from 'lucide-react';
import { Container } from '@atlas/ui';
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
} from '@/layouts/main/components/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Input } from '@atlas/ui';
import { Label } from '@atlas/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui';
import { useCreateSite } from '@/hooks/useAPI';
import { validateSubdomain } from '@/lib/reserved-subdomains';

const WP_LANGUAGES = [
  { value: 'fa_IR', label: 'فارسی' },
  { value: 'en_US', label: 'English' },
  { value: 'ar', label: 'العربية' },
  { value: 'tr_TR', label: 'Türkçe' },
] as const;

// همان اعتبارسنجی سمت سرور (app/api/sites/route.ts) از همان ماژول — فقط برای
// بازخورد لحظه‌ای به کاربر. دروازهٔ واقعی همان route است؛ این‌جا نسخهٔ دوم
// فهرست رزرو نگه داشته نمی‌شود.
const CreateSiteSchema = z.object({
  subdomain: z.string().superRefine((raw, ctx) => {
    const result = validateSubdomain(raw);
    if (!result.ok) {
      ctx.addIssue({ code: 'custom', message: result.message });
    }
  }),
  language: z.enum(['fa_IR', 'en_US', 'ar', 'tr_TR']),
});

type CreateSiteFormData = z.infer<typeof CreateSiteSchema>;

export default function NewSitePage() {
  const router = useRouter();
  const createSite = useCreateSite();

  const {
    register,
    handleSubmit,
    watch,
    control,
    formState: { errors },
  } = useForm<CreateSiteFormData>({
    resolver: zodResolver(CreateSiteSchema),
    defaultValues: { subdomain: '', language: 'fa_IR' },
  });

  const subdomainValue = watch('subdomain');

  const onSubmit = async (data: CreateSiteFormData) => {
    try {
      await createSite.mutateAsync({
        subdomain: data.subdomain.toLowerCase(),
        language: data.language,
      });
      toast.success('ساخت سایت آغاز شد؛ نصب روی سرور چند دقیقه طول می‌کشد');
      // Brief pause so the user sees the toast, then redirect
      setTimeout(() => router.push('/dashboard/sites'), 1200);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'خطا در ساخت سایت';
      toast.error(message);
    }
  };

  // Client bundles can only see NEXT_PUBLIC_* vars — this must be kept in
  // sync with the server-side AATILIS_PANEL_BASE_DOMAIN (see
  // app/api/sites/route.ts) so the preview shown here matches the domain
  // the site is actually created under.
  const panelBaseDomain = process.env.NEXT_PUBLIC_PANEL_BASE_DOMAIN ?? 'aatilis.ir';

  const previewDomain = subdomainValue
    ? `${subdomainValue.toLowerCase()}.${panelBaseDomain}`
    : `your-site.${panelBaseDomain}`;

  return (
    <Fragment>
      <Toaster />
      <Container>
        <Toolbar>
          <ToolbarHeading
            title="ساخت سایت جدید"
            description={`یک زیردامنه رایگان روی ${panelBaseDomain} بسازید`}
          />
          <ToolbarActions>
            <Link href="/dashboard/sites">
              <Button variant="outline" className="gap-2">
                <ArrowRight className="w-4 h-4" />
                بازگشت به سایت‌ها
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="max-w-lg">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5" />
                اطلاعات سایت
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                {/* Subdomain input */}
                <div className="space-y-2">
                  <Label htmlFor="subdomain">نام زیردامنه</Label>
                  <div className="flex items-stretch">
                    <Input
                      id="subdomain"
                      dir="ltr"
                      placeholder="my-site"
                      className="rounded-e-none border-e-0 flex-1 focus-visible:ring-0 focus-visible:ring-offset-0"
                      {...register('subdomain', {
                        onChange: (e) => {
                          // Sanitize on input: only allow a-z0-9-
                          e.target.value = e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]/g, '');
                        },
                      })}
                      autoComplete="off"
                      spellCheck={false}
                    />
                    <span className="flex items-center px-3 rounded-e-md border border-input bg-muted text-muted-foreground text-sm select-none whitespace-nowrap">
                      .{panelBaseDomain}
                    </span>
                  </div>
                  {errors.subdomain ? (
                    <p className="text-xs text-destructive">{errors.subdomain.message}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      فقط حروف انگلیسی کوچک، اعداد و خط‌تیره مجاز است (۳ تا ۳۰ کاراکتر)
                    </p>
                  )}
                </div>

                {/* Language select */}
                <div className="space-y-2">
                  <Label htmlFor="language">زبان وردپرس</Label>
                  <Controller
                    name="language"
                    control={control}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="language" className="w-full">
                          <SelectValue placeholder="انتخاب زبان" />
                        </SelectTrigger>
                        <SelectContent>
                          {WP_LANGUAGES.map((lang) => (
                            <SelectItem key={lang.value} value={lang.value}>
                              {lang.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <p className="text-xs text-muted-foreground">
                    زبان پیش‌فرض محتوا و پنل مدیریت وردپرس سایت شما
                  </p>
                </div>

                {/* Live preview */}
                <div className="rounded-lg border bg-muted/50 p-4 space-y-1">
                  <p className="text-xs text-muted-foreground">پیش‌نمایش آدرس سایت</p>
                  <p
                    className="font-mono font-medium text-sm break-all"
                    dir="ltr"
                  >
                    https://{previewDomain}
                  </p>
                </div>

                {/* Submit */}
                <Button
                  type="submit"
                  className="w-full"
                  disabled={createSite.isPending}
                >
                  {createSite.isPending ? 'در حال ساخت...' : 'ساخت سایت'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </Container>
    </Fragment>
  );
}
