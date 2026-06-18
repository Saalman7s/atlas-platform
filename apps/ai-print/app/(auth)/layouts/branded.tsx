// Source: vendor/metronic/.../app/(auth)/layouts/branded.tsx
import { ReactNode } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';

export function BrandedLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid lg:grid-cols-2 grow min-h-screen">
      <div className="flex justify-center items-center p-8 lg:p-10 order-2 lg:order-1">
        <Card className="w-full max-w-[400px]">
          <CardContent className="p-6">{children}</CardContent>
        </Card>
      </div>

      <div className="lg:rounded-xl lg:border lg:border-border lg:m-5 order-1 lg:order-2 bg-gradient-to-br from-primary/20 via-primary/10 to-background flex items-center">
        <div className="flex flex-col p-8 lg:p-16 gap-4">
          <Link href="/">
            <div className="flex items-center gap-2">
              <div className="size-10 rounded-lg bg-primary/20 flex items-center justify-center">
                <span className="text-primary text-lg font-bold">AI</span>
              </div>
              <span className="text-xl font-semibold">AI Print Platform</span>
            </div>
          </Link>

          <div className="flex flex-col gap-3">
            <h3 className="text-2xl font-semibold">
              دسترسی امن به داشبورد
            </h3>
            <div className="text-base font-medium text-muted-foreground">
              پلتفرم هوش مصنوعی برای تولید تصاویر و مدیریت سفارشات با&nbsp;
              <span className="font-semibold text-foreground">
                امنیت بالا
              </span>
              &nbsp;و رابط کاربری حرفه‌ای.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
