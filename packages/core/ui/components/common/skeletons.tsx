'use client';

// اسکلتون‌های آماده — «بازخورد فوری روی کنش async» (spec بند ۵-۲).
// بدون این، محتوا موقع آمدن می‌پرد (layout shift) و کاربر حس می‌کند صفحه لرزید.
// همه بر پایه‌ی `Skeleton` موجود مترونیک ساخته شده‌اند، نه یک پیاده‌سازی موازی.
import * as React from 'react';
import { cn } from '../../lib/utils';
import { Skeleton } from '../ui/skeleton';
import { Card, CardContent, CardHeader } from '../ui/card';

/** چند خط متن با عرض‌های نامساوی — شبیه پاراگراف واقعی، نه چند نوار هم‌اندازه */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  const widths = ['w-full', 'w-11/12', 'w-4/5', 'w-2/3', 'w-3/4'];
  return (
    <div className={cn('space-y-2', className)} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn('h-3', widths[i % widths.length])} />
      ))}
    </div>
  );
}

/** اسکلتون یک کارت فهرست — جایگزین یک `<Card>` در حال بارگذاری */
export function SkeletonCard({ className, lines = 2 }: { className?: string; lines?: number }) {
  return (
    <Card className={className} aria-hidden="true">
      <CardHeader>
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </CardHeader>
      <CardContent className="space-y-3 py-4">
        <div className="flex flex-wrap gap-1.5">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <SkeletonText lines={lines} />
      </CardContent>
    </Card>
  );
}

/** فهرست کارت — پیش‌فرض ۳ تا، کافی برای پر کردن یک صفحه‌ی موبایل */
export function SkeletonCardList({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('space-y-3', className)} role="status" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

/** اسکلتون جدول — ستون‌ها با عرض واقعی، تا وقتی داده آمد جدول جابه‌جا نشود */
export function SkeletonTable({
  rows = 5,
  columns = 4,
  className,
}: {
  rows?: number;
  columns?: number;
  className?: string;
}) {
  return (
    <div className={cn('overflow-hidden rounded-xl border border-border', className)} role="status" aria-busy="true">
      <div className="flex gap-4 border-b border-border bg-muted/40 px-4 py-3">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className={cn('h-3', i === 0 ? 'w-32' : 'w-20')} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 border-b border-border/60 px-4 py-3.5 last:border-b-0">
          {Array.from({ length: columns }).map((_, c) => (
            <Skeleton key={c} className={cn('h-3.5', c === 0 ? 'w-32' : 'w-20')} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** ردیف کارت‌های KPI — هم‌اندازه‌ی `StatTile` تا موقع جایگزینی چیزی نپرد */
export function SkeletonStats({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('grid grid-cols-2 gap-3 lg:grid-cols-4', className)} role="status" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-xl border border-border bg-card p-4">
          <Skeleton className="h-2.5 w-16" />
          <Skeleton className="mt-2.5 h-5 w-24" />
          <Skeleton className="mt-2 h-2 w-12" />
        </div>
      ))}
    </div>
  );
}
