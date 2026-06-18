// Source: vendor/metronic/.../app/(auth)/signin/page.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { signIn } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { getSigninSchema, SigninSchemaType } from '../forms/signin-schema';

export default function LoginPage() {
  const router = useRouter();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<SigninSchemaType>({
    resolver: zodResolver(getSigninSchema()),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  });

  async function onSubmit(values: SigninSchemaType) {
    setIsProcessing(true);
    setError(null);

    try {
      const response = await signIn('password', {
        redirect: false,
        identifier: values.email,
        password: values.password,
      });

      if (response?.error) {
        // Try to parse error as JSON, fallback to raw string
        try {
          const errorData = JSON.parse(response.error);
          setError(errorData.message || 'ایمیل یا رمز عبور اشتباه است.');
        } catch {
          setError('ایمیل یا رمز عبور اشتباه است.');
        }
      } else if (response?.ok) {
        // Successful login
        router.push('/dashboard');
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'خطای غیرمنتظره‌ای رخ داد. لطفاً دوباره تلاش کنید.',
      );
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="block w-full space-y-5"
      >
        <div className="space-y-1.5 pb-3">
          <h1 className="text-2xl font-semibold tracking-tight text-center">
            ورود به AI Print Platform
          </h1>
          <p className="text-sm text-muted-foreground text-center">
            برای ادامه، ایمیل یا موبایل و رمز عبور خود را وارد کنید
          </p>
          <p className="text-xs text-info text-center mt-2">
            کاربر پیش‌فرض:{' '}
            <span className="font-mono font-semibold">09000000000</span>
            {' / '}
            <span className="font-mono font-semibold">123456</span>
          </p>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertIcon>
              <AlertCircle />
            </AlertIcon>
            <AlertTitle>{error}</AlertTitle>
          </Alert>
        )}

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>ایمیل یا موبایل</FormLabel>
              <FormControl>
                <Input placeholder="09000000000 یا example@domain.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <div className="flex justify-between items-center gap-2.5">
                <FormLabel>رمز عبور</FormLabel>
                <Link
                  href="/reset-password"
                  className="text-sm font-semibold text-foreground hover:text-primary"
                >
                  فراموشی رمز عبور؟
                </Link>
              </div>
              <div className="relative">
                <Input
                  placeholder="رمز عبور خود را وارد کنید"
                  type={passwordVisible ? 'text' : 'password'}
                  {...field}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPasswordVisible(!passwordVisible)}
                  className="absolute end-0 top-1/2 -translate-y-1/2 h-7 w-7 me-1.5"
                  aria-label={
                    passwordVisible ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'
                  }
                >
                  {passwordVisible ? (
                    <EyeOff className="size-4 text-muted-foreground" />
                  ) : (
                    <Eye className="size-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex items-center gap-2">
          <FormField
            control={form.control}
            name="rememberMe"
            render={({ field }) => (
              <>
                <Checkbox
                  id="remember-me"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(!!checked)}
                />
                <label
                  htmlFor="remember-me"
                  className="text-sm leading-none text-muted-foreground cursor-pointer"
                >
                  مرا به خاطر بسپار
                </label>
              </>
            )}
          />
        </div>

        <div className="flex flex-col gap-2.5">
          <Button type="submit" disabled={isProcessing} className="w-full">
            {isProcessing ? (
              <Loader2 className="size-4 animate-spin" />
            ) : null}
            ورود
          </Button>
        </div>

        <p className="text-sm text-muted-foreground text-center">
          حساب کاربری ندارید؟{' '}
          <Link
            href="/signup"
            className="text-sm font-semibold text-foreground hover:text-primary"
          >
            ثبت‌نام کنید
          </Link>
        </p>
      </form>
    </Form>
  );
}
