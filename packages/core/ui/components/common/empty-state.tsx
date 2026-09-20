'use client'

// حالت خالی مشترک — Source: الگوی EmptyState مترونیک
// (vendor/metronic/metronic-tailwind-react-demos).
//
// ⚠️ این کامپوننت ~۸۰ محل فراخوانی در ۵ اپ دارد. هر تغییری این‌جا باید **افزودنی**
// باشد: امضای قدیمی (`title`/`description`/`illustration="۱۱"`/`actionLabel`+
// `actionHref|onAction`) دقیقاً همان‌طور کار می‌کند که می‌کرد. مسیر تصویرِ
// `/media/illustrations/<n>.svg` عمداً حذف نشد — اپ‌های اعتبار/بازار/میزبان روی آن
// نشسته‌اند و این فایل‌ها در public هر کدام هست.
//
// آنچه اضافه شد:
//   `art`      طرح SVG درون‌خطی از illustrations.tsx — بدون درخواست شبکه، بدون
//              نسخه‌ی دوم برای حالت تاریک (currentColor/توکن، قاعده‌ی ۶).
//              اگر داده شود بر `illustration` اولویت دارد.
//   `variant`  'card' (پیش‌فرض، رفتار قبلی) یا 'plain' برای وقتی که خودِ محل
//              فراخوانی از قبل داخل یک Card/سلول جدول است و کارت تودرتو زشت می‌شود.
//   `children` جای کنش‌های سفارشی، کنار یا به‌جای دکمه‌ی actionLabel.
//
// قاعده‌ی ۱۳: هیچ رشته‌ی کاربرپسندی در این فایل نیست — همه از props می‌آید.
import type { ReactNode } from 'react'
import Link from 'next/link'
import { Button } from '../ui/button'
import { Card, CardContent } from '../ui/card'
import { cn } from '../../lib/utils'
import { Illustration, type IllustrationName } from './illustrations'
import { FadeIn, Pop } from './motion'

interface EmptyStateProps {
  title: string
  description?: string
  /** طرح درون‌خطی — راه توصیه‌شده. بر `illustration` اولویت دارد. */
  art?: IllustrationName
  /** مسیر قدیمی `/media/illustrations/<n>.svg` — برای سازگاری عقب‌رو نگه داشته شده */
  illustration?: string
  actionLabel?: string
  actionHref?: string
  onAction?: () => void
  variant?: 'card' | 'plain'
  className?: string
  children?: ReactNode
}

export function EmptyState({
  title,
  description,
  art,
  illustration = '2',
  actionLabel,
  actionHref,
  onAction,
  variant = 'card',
  className,
  children,
}: EmptyStateProps) {
  const hasDark = ['1', '2', '10', '11', '18', '19', '20'].includes(illustration)

  const body = (
    <>
      <div className="grid justify-center py-5">
        {art ? (
          // Pop: طرح کمی دیرتر و با مقیاس وارد می‌شود تا چشم اول عنوان را نگیرد
          <Pop delay={0.04}>
            <Illustration name={art} className="text-muted-foreground" />
          </Pop>
        ) : (
          <>
            <img
              src={`/media/illustrations/${illustration}.svg`}
              className={hasDark ? 'dark:hidden max-h-[170px]' : 'max-h-[170px]'}
              alt=""
            />
            {hasDark && (
              <img
                src={`/media/illustrations/${illustration}-dark.svg`}
                className="hidden dark:block max-h-[170px]"
                alt=""
              />
            )}
          </>
        )}
      </div>
      <p className="text-lg font-semibold text-center mb-1">{title}</p>
      {description && (
        <p className="text-sm text-muted-foreground text-center max-w-xs mx-auto mb-5">
          {description}
        </p>
      )}
      {actionLabel && actionHref && (
        <div className="flex justify-center mt-5">
          <Button asChild size="sm"><Link href={actionHref}>{actionLabel}</Link></Button>
        </div>
      )}
      {actionLabel && onAction && (
        <div className="flex justify-center mt-5">
          <Button size="sm" onClick={onAction}>{actionLabel}</Button>
        </div>
      )}
      {children && <div className="flex justify-center mt-5">{children}</div>}
    </>
  )

  if (variant === 'plain') {
    return (
      <FadeIn className={cn('px-4 py-8', className)}>{body}</FadeIn>
    )
  }

  return (
    <FadeIn>
      <Card className={cn('p-8 lg:p-12', className)}>
        <CardContent className="p-0">{body}</CardContent>
      </Card>
    </FadeIn>
  )
}
