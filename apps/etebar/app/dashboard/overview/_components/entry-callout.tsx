import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@atlas/ui';
import { Card, CardContent, CardFooter } from '@atlas/ui';

interface IEntryCalloutProps {
  className?: string;
  income: number;
  expenses: number;
  net: number;
  title?: string;
  titleHref?: string;
  description?: ReactNode;
  footerLabel?: string;
  footerHref?: string;
  /** دکمه‌ی درشت اصلی (مثلاً «خرید سهام») — جای لینک پاورقی می‌نشیند */
  primaryAction?: { label: string; href: string };
}

const EntryCallout = ({
  className,
  title = 'سامانه مدیریت اعتبارات',
  titleHref = '/dashboard/credits',
  description = (
    <>
      سامانه جامع مدیریت اعتبار سازمانی با <br />
      امکانات کامل مدیریت پرسنل، تأمین‌کنندگان، <br />
      قراردادها، درخواست‌های خرید، معرفی‌نامه‌ها، <br />
      اقساط و هزینه‌ها برای کنترل بهتر منابع مالی.
    </>
  ),
  footerLabel = 'مشاهده گزارش‌ها',
  footerHref = '/dashboard/reports/financial',
  primaryAction,
}: IEntryCalloutProps) => {
  return (
    <Fragment>
      <style>
        {`
          .entry-callout-bg {
            background-image: url('${toAbsoluteUrl('/media/app/logo-typo-350.png')}');
          }
          .dark .entry-callout-bg {
            background-image: url('${toAbsoluteUrl('/media/app/logo-typo-350.png')}');
          }
        `}
      </style>

      <Card className={`h-full ${className}`}>
        <CardContent className="relative isolate overflow-hidden p-10 bg-[length:70%] rtl:[background-position:-10%_25%] [background-position:175%_25%] bg-no-repeat entry-callout-bg">
          {/* محو کردن تصویر پس‌زمینه: لایه‌ی گرادیان هم‌رنگ کارت تا متن در هر دو تم خوانا بماند */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-l from-card/95 via-card/85 to-card/70" />
          <div className="flex flex-col justify-center gap-4 max-w-[80%]">
            <h2 className="text-xl font-semibold text-mono leading-relaxed">
              خوش آمدید به  <br />
              <Button mode="link" asChild className="text-xl font-semibold">
              <Link href={titleHref}>{title}</Link>
              </Button><br />
            </h2>

            <p className="text-sm font-normal text-secondary-foreground leading-6">
              {description}
            </p>
          </div>
        </CardContent>
        <CardFooter className="justify-center">
          {primaryAction ? (
            <Button size="lg" className="w-full sm:w-auto sm:min-w-56 text-base" asChild>
              <Link href={primaryAction.href}>{primaryAction.label}</Link>
            </Button>
          ) : (
            <Button mode="link" underlined="dashed" asChild>
              <Link href={footerHref}>{footerLabel}</Link>
            </Button>
          )}
        </CardFooter>
      </Card>
    </Fragment>
  );
};

export { EntryCallout, type IEntryCalloutProps };
