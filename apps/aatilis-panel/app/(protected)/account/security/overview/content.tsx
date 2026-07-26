'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { LoaderCircleIcon } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { toJalali } from '@atlas/persian-date';
import { apiFetch } from '@/lib/api';
import { Badge } from '@atlas/ui';
import { Button } from '@atlas/ui';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardHeading,
  CardTitle,
} from '@atlas/ui';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@atlas/ui';
import { ContentLoader } from '@atlas/ui';
import { Input } from '@atlas/ui';

const PasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'رمز عبور فعلی الزامی است'),
    newPassword: z.string().min(8, 'رمز عبور جدید باید حداقل ۸ کاراکتر باشد'),
    confirmPassword: z.string().min(1, 'تکرار رمز عبور الزامی است'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'رمز عبور جدید و تکرار آن یکسان نیستند',
    path: ['confirmPassword'],
  });

type PasswordSchemaType = z.infer<typeof PasswordSchema>;

interface AccountUser {
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export function AccountOverviewContent() {
  const { data: user, isLoading } = useQuery<AccountUser>({
    queryKey: ['account-profile'],
    queryFn: async () => {
      const response = await apiFetch('/api/user-management/account');
      if (!response.ok) {
        const { message } = await response.json();
        throw new Error(message);
      }
      return response.json();
    },
  });

  const form = useForm<PasswordSchemaType>({
    resolver: zodResolver(PasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const [showForm, setShowForm] = useState(false);

  const mutation = useMutation({
    mutationFn: async (values: PasswordSchemaType) => {
      const response = await apiFetch('/api/auth/change-password-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const { message } = await response.json();
        throw new Error(message);
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success('رمز عبور با موفقیت تغییر یافت');
      form.reset();
      setShowForm(false);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'خطایی رخ داد');
    },
  });

  const handleSubmit = (values: PasswordSchemaType) => {
    mutation.mutate(values);
  };

  if (isLoading || !user) {
    return <ContentLoader className="mt-[10%]" />;
  }

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5 lg:w-[500px] mx-auto">
      <Card>
        <CardHeader className="py-4">
          <CardHeading>
            <CardTitle>اطلاعات حساب</CardTitle>
            <CardDescription>خلاصه‌ی وضعیت حساب کاربری شما</CardDescription>
          </CardHeading>
        </CardHeader>
        <CardContent className="py-6 space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-secondary-foreground">ایمیل</span>
            <span className="font-medium">{user.email}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-secondary-foreground">نقش</span>
            <Badge variant={user.role === 'ADMIN' ? 'primary' : 'secondary'}>
              {user.role === 'ADMIN' ? 'مدیر' : 'کاربر'}
            </Badge>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-secondary-foreground">وضعیت</span>
            <Badge variant={user.isActive ? 'success' : 'destructive'}>
              {user.isActive ? 'فعال' : 'غیرفعال'}
            </Badge>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-secondary-foreground">عضویت از</span>
            <span className="font-medium">{toJalali(new Date(user.createdAt))}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="py-4">
          <CardHeading>
            <CardTitle>رمز عبور</CardTitle>
            <CardDescription>برای امنیت بیشتر، رمز عبور خود را به‌روز نگه دارید</CardDescription>
          </CardHeading>
        </CardHeader>
        <CardContent className="py-6">
          {!showForm ? (
            <Button variant="outline" onClick={() => setShowForm(true)}>
              تغییر رمز عبور
            </Button>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="currentPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>رمز عبور فعلی</FormLabel>
                      <FormControl>
                        <Input type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>رمز عبور جدید</FormLabel>
                      <FormControl>
                        <Input type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>تکرار رمز عبور جدید</FormLabel>
                      <FormControl>
                        <Input type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      form.reset();
                      setShowForm(false);
                    }}
                  >
                    انصراف
                  </Button>
                  <Button type="submit" disabled={mutation.status === 'pending'}>
                    {mutation.status === 'pending' && (
                      <LoaderCircleIcon className="animate-spin" />
                    )}
                    ذخیره
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
