'use client';

import { Fragment } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast, Toaster } from 'sonner';
import Link from 'next/link';
import { ArrowRight, Globe } from 'lucide-react';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
} from '@/layouts/main/components/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCreateSite } from '@/hooks/useAPI';

const CreateSiteSchema = z.object({
  subdomain: z
    .string()
    .min(3, 'حداقل ۳ کاراکتر وارد کنید')
    .max(30, 'حداکثر ۳۰ کاراکتر مجاز است')
    .regex(
      /^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]{1,2}$/,
      'فقط حروف انگلیسی کوچک، اعداد و خط‌تیره مجاز است',
    ),
});

type CreateSiteFormData = z.infer<typeof CreateSiteSchema>;

export default function NewSitePage() {
  const router = useRouter();
  const createSite = useCreateSite();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CreateSiteFormData>({
    resolver: zodResolver(CreateSiteSchema),
    defaultValues: { subdomain: '' },
  });

  const subdomainValue = watch('subdomain');

  const onSubmit = async (data: CreateSiteFormData) => {
    try {
      await createSite.mutateAsync({ subdomain: data.subdomain.toLowerCase() });
      toast.success('سایت با موفقیت ساخته شد');
      // Brief pause so the user sees the toast, then redirect
      setTimeout(() => router.push('/dashboard/sites'), 1200);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'خطا در ساخت سایت';
      toast.error(message);
    }
  };

  const previewDomain = subdomainValue
    ? `${subdomainValue.toLowerCase()}.aatilis.ir`
    : 'your-site.aatilis.ir';

  return (
    <Fragment>
      <Toaster />
      <Container>
        <Toolbar>
          <ToolbarHeading
            title="ساخت سایت جدید"
            description="یک زیردامنه رایگان روی aatilis.ir بسازید"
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
                      .aatilis.ir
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
