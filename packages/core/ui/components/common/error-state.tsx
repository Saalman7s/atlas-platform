'use client';

// صفحه‌ی خطای مشترک — Source: صفحات خطای مترونیک
// (vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/authentication/error-404.html
//  و .../error-500.html). ساختار عیناً از همان‌جاست: طرح تصویری → نشان کد خطا →
// تیتر → توضیح → کنش. تفاوت‌ها با آپ‌استریم، همه عمدی:
//
//   • تصویر از `assets/media/illustrations/19.svg` + نسخه‌ی `19-dark.svg` نمی‌آید،
//     بلکه طرح درون‌خطی `illustrations.tsx` است — یک درخواست شبکه کمتر و **بدون
//     نسخه‌ی دوم برای حالت تاریک**، چون رنگ از توکن و `currentColor` می‌آید.
//     مترونیک دو فایل SVG جدا دارد و با `dark:hidden`/`light:hidden` عوضشان می‌کند.
//   • جست‌وجوی «Search Metronic» در صفحه‌ی ۴۰۴ آپ‌استریم حذف شد — این پلتفرم
//     جست‌وجوی سراسری ندارد، پس آن فیلد جایی نمی‌برد.
//   • هیچ رشته‌ی کاربرپسندی این‌جا نیست (قاعده‌ی ۱۳) — همه از props می‌آید.
//
// ⚠️ چرا در هسته و نه در اپ: پیش از این، `apps/aatilis-panel` و `apps/etebar` هر
// کدام نسخه‌ی دستی و ناهمگون خودشان را داشتند (یکی با رنگ هاردکد `bg-gray-50` و
// `text-blue-600`، یکی با `Alert`) و هفت اپ دیگر **هیچ** صفحه‌ی خطایی نداشتند —
// یعنی هر خطای Server Component به کاربر «A server error occurred» خام نشان
// می‌داد. این کامپوننت جای هر سه است.
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { cn } from '../../lib/utils';
import { Illustration, type IllustrationName } from './illustrations';
import { FadeIn, Pop } from './motion';

export interface ErrorStateProps {
  /** تیتر اصلی — «این صفحه را پیدا نکردیم» و مانند آن */
  title: string;
  /** توضیح یک‌خطی زیر تیتر */
  description?: string;
  /** نشان بالای تیتر — مثل «خطای ۴۰۴». اگر ندهی، نشان نمایش داده نمی‌شود. */
  badge?: string;
  /** لحن نشان و طرح — `danger` برای خطای واقعی سرور، `muted` برای ۴۰۴/دسترسی */
  tone?: 'muted' | 'danger';
  /** طرح درون‌خطی. پیش‌فرض `search` (همان چیزی که آپ‌استریم برای ۴۰۴ می‌گذارد). */
  art?: IllustrationName;
  /** دکمه‌ی اصلی — یا لینک است یا کنش کلاینتی، نه هر دو */
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  /** دکمه‌ی دوم، معمولاً «بازگشت به خانه» کنار «تلاش مجدد» */
  secondaryLabel?: string;
  secondaryHref?: string;
  /** کد ارجاع برای پیگیری — digest نکست. زیر همه با قلم ریز می‌آید. */
  reference?: string;
  /** برچسب کد ارجاع، مثلاً «کد خطا» */
  referenceLabel?: string;
  className?: string;
  children?: ReactNode;
}

export function ErrorState({
  title,
  description,
  badge,
  tone = 'muted',
  art = 'search',
  actionLabel,
  actionHref,
  onAction,
  secondaryLabel,
  secondaryHref,
  reference,
  referenceLabel,
  className,
  children,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        // `min-h-[60vh]` و نه `h-[95%]` آپ‌استریم: این کامپوننت هم داخل پوسته‌ی
        // داشبورد استفاده می‌شود و هم به‌تنهایی در global-error، و درصدِ ارتفاع در
        // حالت دوم به والدِ بی‌ارتفاع گره می‌خورد و جمع می‌شود.
        'flex min-h-[60vh] w-full flex-col items-center justify-center px-4 py-10 text-center',
        className,
      )}
    >
      <Pop>
        <Illustration
          name={art}
          className={cn('mb-8 max-w-[180px]', tone === 'danger' && 'text-destructive/70')}
        />
      </Pop>

      <FadeIn className="flex flex-col items-center">
        {badge && (
          <Badge
            variant={tone === 'danger' ? 'destructive' : 'secondary'}
            appearance="outline"
            size="lg"
            className="mb-3"
          >
            {badge}
          </Badge>
        )}

        <h3 className="mb-2 text-2xl font-semibold text-foreground">{title}</h3>

        {description && (
          <p className="mb-8 max-w-md text-base leading-relaxed text-secondary-foreground">
            {description}
          </p>
        )}

        {(actionLabel || secondaryLabel || children) && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            {actionLabel &&
              (actionHref ? (
                <Button asChild>
                  <Link href={actionHref}>{actionLabel}</Link>
                </Button>
              ) : (
                <Button onClick={onAction}>{actionLabel}</Button>
              ))}
            {secondaryLabel && secondaryHref && (
              <Button asChild variant="outline">
                <Link href={secondaryHref}>{secondaryLabel}</Link>
              </Button>
            )}
            {children}
          </div>
        )}

        {reference && (
          // کد ارجاع باید دیده شود ولی نباید بترساند — پس ریز، کم‌رنگ و در انتها.
          // `dir="ltr"` چون digest نکست همیشه رقم لاتین است و در متن راست‌به‌چپ
          // وارونه خوانده می‌شود.
          <p className="mt-8 text-xs text-muted-foreground">
            {referenceLabel && <span>{referenceLabel}: </span>}
            <span dir="ltr" className="font-mono">
              {reference}
            </span>
          </p>
        )}
      </FadeIn>
    </div>
  );
}
