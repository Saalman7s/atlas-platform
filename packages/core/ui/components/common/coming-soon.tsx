'use client';

// سیستم یکدست «به‌زودی» — یک زبان بصری برای همه‌ی اپ‌های اطلس.
// Source: الگوی EmptyState مترونیک (vendor/metronic/metronic-tailwind-react-demos)
// قاعده‌ی ۱۳ AGENT_TEMPLATE: رشته‌ها اینجا انگلیسی می‌مانند و ترجمه در
// apps/<app>/i18n/messages/fa.json زیر namespace `atlasUi` می‌آید.
import { type ReactNode } from 'react';
import i18next from 'i18next';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { cn } from '../../lib/utils';
import { Badge } from '../ui/badge';
import { Card, CardContent } from '../ui/card';
import { KeenIcon } from '../ui/keenicons';
import { Illustration, type IllustrationName } from './illustrations';
import { FadeIn, Stagger, StaggerItem } from './motion';

/**
 * برچسب یکدست — «به‌زودی» یا «در فاز ۲».
 * از نمونه‌ی سراسری i18next می‌خواند تا هم داخل کامپوننت و هم داخل
 * `comingSoonToast()` (که hook نیست) یک متن واحد تولید شود.
 */
export function comingSoonLabel(expectedSprint?: string | number): string {
  return expectedSprint
    ? i18next.t('atlasUi.comingSoon.inPhase', { defaultValue: 'In phase {{phase}}', phase: expectedSprint })
    : i18next.t('atlasUi.comingSoon.label', { defaultValue: 'Coming soon' });
}

export function useComingSoonLabel(expectedSprint?: string | number): string {
  const { t } = useTranslation();
  return expectedSprint
    ? t('atlasUi.comingSoon.inPhase', { defaultValue: 'In phase {{phase}}', phase: expectedSprint })
    : t('atlasUi.comingSoon.label', { defaultValue: 'Coming soon' });
}

export interface ComingSoonBadgeProps {
  expectedSprint?: string | number;
  className?: string;
}

export function ComingSoonBadge({ expectedSprint, className }: ComingSoonBadgeProps) {
  const label = useComingSoonLabel(expectedSprint);
  return (
    <Badge
      variant="warning"
      appearance="light"
      size="sm"
      className={cn('shrink-0 gap-1', className)}
    >
      <KeenIcon icon="rocket" className="text-[11px]" />
      {label}
    </Badge>
  );
}

/** پاسخ یکسان به کلیک روی هر کنترل غیرفعال — هیچ اپی toast دست‌ساز نمی‌نویسد */
export function comingSoonToast(feature?: string, expectedSprint?: string | number) {
  const label = comingSoonLabel(expectedSprint);
  toast.info(feature ? `${feature} — ${label}` : label, {
    description: i18next.t('atlasUi.comingSoon.toastDescription', {
      defaultValue:
        'This section is not active yet. What you see is a demo sample, not your real data.',
    }),
  });
}

export type ComingSoonVariant = 'page' | 'section' | 'card' | 'overlay';

export interface ComingSoonProps {
  title: string;
  description?: ReactNode;
  /** فهرست کوتاه از آنچه این بخش انجام خواهد داد */
  bullets?: string[];
  expectedSprint?: string | number;
  icon?: string;
  variant?: ComingSoonVariant;
  className?: string;
  /**
   * طرح SVG درون‌خطی بالای عنوان. پیش‌فرض فقط در variant="page" روشن است —
   * آن‌جا صفحه خالی است و جا دارد. در card/section/overlay محتوا فشرده است و
   * طرحِ ۲۰۰px آن را می‌شکند، پس آن‌ها همان دایره‌ی آیکون را نگه می‌دارند.
   * `false` طرح را در هر واریانتی خاموش می‌کند.
   */
  art?: IllustrationName | false;
  /** فقط در variant="overlay" — محتوای نمونه‌ای که پشت روکش دیده می‌شود */
  children?: ReactNode;
}

export function ComingSoon({
  title,
  description,
  bullets,
  expectedSprint,
  icon = 'rocket',
  variant = 'page',
  className,
  art,
  children,
}: ComingSoonProps) {
  const resolvedArt = art === false ? null : (art ?? (variant === 'page' ? 'comingSoon' : null));

  const body = (
    <div className="flex flex-col items-center text-center gap-3">
      {resolvedArt ? (
        <Illustration name={resolvedArt} className="mb-1 text-muted-foreground" />
      ) : (
        <div className="flex size-12 items-center justify-center rounded-full border border-[var(--color-warning-soft,var(--color-yellow-200))] dark:border-[var(--color-warning-soft,var(--color-yellow-900))] bg-[var(--color-warning-soft,var(--color-yellow-50))] dark:bg-[var(--color-warning-soft,var(--color-yellow-950))] text-[var(--color-warning-accent,var(--color-yellow-600))]">
          <KeenIcon icon={icon} className="text-xl" />
        </div>
      )}
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          <ComingSoonBadge expectedSprint={expectedSprint} />
        </div>
        {description && (
          <p className="max-w-lg text-sm text-muted-foreground leading-6">{description}</p>
        )}
      </div>
      {bullets && bullets.length > 0 && (
        // آبشار کوتاه روی بند‌ها — چشم از بالا به پایین هدایت می‌شود به‌جای اینکه
        // کل فهرست یک‌جا ظاهر شود. با reduced-motion خودِ Stagger بی‌اثر می‌شود.
        // Stagger/StaggerItem یک <div> رندر می‌کنند، پس معنای فهرست با role دستی
        // برگردانده می‌شود — وگرنه screen reader دیگر «فهرست، ۴ مورد» نمی‌گوید.
        <Stagger role="list" className="mx-auto flex max-w-lg flex-col gap-1.5 text-start" gap={0.04}>
          {bullets.map((b) => (
            <StaggerItem role="listitem" key={b} className="flex items-start gap-2 text-sm text-muted-foreground">
              <KeenIcon icon="check-circle" className="mt-0.5 text-sm text-primary/70 shrink-0" />
              <span>{b}</span>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );

  if (variant === 'overlay') {
    return (
      <div className={cn('relative isolate overflow-hidden rounded-xl', className)}>
        <div aria-hidden className="pointer-events-none select-none opacity-40 blur-[2px]">
          {children}
        </div>
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/70 p-6 backdrop-blur-[2px]">
          {body}
        </div>
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <Card className={cn('border-dashed', className)}>
        <CardContent className="py-6">{body}</CardContent>
      </Card>
    );
  }

  if (variant === 'section') {
    return (
      <div className={cn('rounded-xl border border-dashed border-input bg-muted/30 px-6 py-8', className)}>
        {body}
      </div>
    );
  }

  return (
    <FadeIn
      className={cn(
        'flex min-h-[320px] items-center justify-center rounded-xl border border-dashed border-input bg-muted/20 px-6 py-14',
        className,
      )}
    >
      {body}
    </FadeIn>
  );
}

/** نوار هشدار «داده‌ی نمونه» — کاربر هرگز نمونه را داده‌ی واقعی خودش نپندارد */
export function SampleDataNotice({
  className,
  expectedSprint,
}: {
  className?: string;
  expectedSprint?: string | number;
}) {
  const { t } = useTranslation();
  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-lg border border-[var(--color-warning-soft,var(--color-yellow-200))] dark:border-[var(--color-warning-soft,var(--color-yellow-900))] bg-[var(--color-warning-soft,var(--color-yellow-50))] dark:bg-[var(--color-warning-soft,var(--color-yellow-950))] px-3 py-2 text-xs text-[var(--color-warning-accent,var(--color-yellow-600))]',
        className,
      )}
    >
      <KeenIcon icon="information-2" className="text-sm shrink-0" />
      <span>
        {expectedSprint
          ? t('atlasUi.comingSoon.sampleDataInPhase', {
              defaultValue:
                'The data on this page is a demo sample and is not saved to your account — real activation in phase {{phase}}.',
              phase: expectedSprint,
            })
          : t('atlasUi.comingSoon.sampleData', {
              defaultValue: 'The data on this page is a demo sample and is not saved to your account.',
            })}
      </span>
    </div>
  );
}
