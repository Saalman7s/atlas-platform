'use client'

// Source: apps/bazaar/app/(protected)/dashboard/components/top-debtors-card.tsx
// (کپی shell: همان Card/CardHeader/CardHeading؛ دادهٔ واقعی از پ۱۰ ب —
//  endpoint کارت ۰۵: GET /api/inventory/discrepancies?countOnly=1)
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardHeading, Skeleton } from '@atlas/ui'
import { apiFetch } from '@/lib/api-fetch'

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
function toPersianDigits(value: number): string {
  return String(value).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]!)
}

export function OpenDiscrepanciesCard() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['bazaar-open-discrepancies-count'],
    queryFn: () =>
      apiFetch<{ success: true; data: { openCount: number } }>(
        '/api/inventory/discrepancies?countOnly=1',
      ),
  })

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardHeading>مغایرت‌های باز انبار</CardHeading>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-12 w-24 rounded-md" />
        </CardContent>
      </Card>
    )
  }

  if (isError) {
    return (
      <Card>
        <CardHeader>
          <CardHeading>مغایرت‌های باز انبار</CardHeading>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-destructive">
            {error instanceof Error ? error.message : 'خطا در بارگذاری'}
          </p>
        </CardContent>
      </Card>
    )
  }

  const openCount = data?.data?.openCount ?? 0

  return (
    <Card>
      <CardHeader>
        <CardHeading>مغایرت‌های باز انبار</CardHeading>
      </CardHeader>
      <CardContent>
        {openCount === 0 ? (
          <div className="flex flex-col gap-1">
            <span className="text-3xl font-bold text-muted-foreground">
              {toPersianDigits(0)}
            </span>
            <p className="text-sm text-muted-foreground">مغایرت باز وجود ندارد</p>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <Link
              href="/inventory/discrepancies?status=OPEN"
              className="text-3xl font-bold text-destructive hover:underline"
            >
              {toPersianDigits(openCount)}
            </Link>
            <p className="text-sm text-muted-foreground">
              مغایرت باز —{' '}
              <Link
                href="/inventory/discrepancies?status=OPEN"
                className="underline underline-offset-2 hover:text-foreground"
              >
                مشاهده
              </Link>
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
