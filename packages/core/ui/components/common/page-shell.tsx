'use client';

// Source: الگوی «Container + Toolbar» مترونیک (vendor/metronic/metronic-tailwind-react-demos)
// خلاصه‌شده در docs/core/AGENT_TEMPLATE.md § «Container + Toolbar (الگوی هر صفحه)».
// هیچ اپی Toolbar دست‌ساز خودش را نمی‌سازد — قاعده‌ی ۰ AGENT_TEMPLATE.
import { type ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Container } from './container';
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from './toolbar';
import { ComingSoonBadge } from './coming-soon';

export interface PageShellProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  /** نشان یکدست «به‌زودی» کنار عنوان صفحه */
  comingSoon?: boolean;
  expectedSprint?: string | number;
  children: ReactNode;
}

export function PageShell({
  title,
  description,
  actions,
  comingSoon,
  expectedSprint,
  children,
}: PageShellProps) {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle className="flex items-center gap-2">
              {title}
              {comingSoon && <ComingSoonBadge expectedSprint={expectedSprint} />}
            </ToolbarTitle>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </ToolbarHeading>
          {actions && <ToolbarActions>{actions}</ToolbarActions>}
        </Toolbar>
      </Container>
      <Container className="space-y-5 pb-10">{children}</Container>
    </>
  );
}

export interface StatTileProps {
  label: string;
  /**
   * `ReactNode` و نه `string` — تا محل فراخوانی بتواند مثلاً
   * `<AnimatedNumber value={59} format={toPersianDigits} />` بدهد و عدد به‌جای
   * پریدن، بالا بیاید. قالب‌بندی (رقم فارسی، جداکننده) بیرون می‌ماند چون این
   * کامپوننت مشترک است و نباید هیچ فرضی درباره‌ی locale بکند (قاعده‌ی ۱۳/۱۴).
   * رشته‌ی ساده هم مثل قبل کار می‌کند.
   */
  value: ReactNode;
  hint?: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
  className?: string;
}

/** کارت KPI — Source: vendor/metronic/.../store-admin (بلوک آمار داشبورد) */
export function StatTile({ label, value, hint, tone = 'default', className }: StatTileProps) {
  const toneClass =
    tone === 'success'
      ? 'text-[var(--color-success-accent,var(--color-green-600))]'
      : tone === 'warning'
        ? 'text-[var(--color-warning-accent,var(--color-yellow-600))]'
        : tone === 'danger'
          ? 'text-destructive'
          : 'text-foreground';

  return (
    <div className={cn('rounded-xl border border-border bg-card p-4', className)}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('mt-1 text-xl font-semibold', toneClass)}>{value}</p>
      {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
