// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/
// components/user-profile.tsx:87-141 — the `<dl className="grid grid-cols-[auto_1fr] …">` /
// `grid-cols-subgrid` label-value list of the Metronic detail page, verbatim.
//
// Lifted from apps/barname/app/dashboard/waybills/[id]/_components/detail-list.tsx, whose own
// header said it moves here "the moment a second detail page needs it" — rule ۰ says now.
// Nothing domain-specific and no text of its own: every label and value is a prop (rule ۱۳).
//
// Two deliberate differences from upstream, both inherited from the first consumer:
//   • upstream carries `mb-5` on the `<dl>`; here spacing is the caller's (`className="mb-5"`
//     restores the upstream rhythm), because this list is used inside tab bodies that space
//     themselves.
//   • upstream sets the label column with `md:w-64` on the first `<dt>` only; here every row
//     carries `md:w-56` — subgrid shares the column either way, and a row can override it.
import { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export interface DetailListProps {
  children: ReactNode;
  className?: string;
}

export function DetailList({ children, className }: DetailListProps) {
  return (
    <dl className={cn('grid grid-cols-[auto_1fr] gap-3 text-sm [&_dt]:text-muted-foreground', className)}>
      {children}
    </dl>
  );
}

export interface DetailRowProps {
  label: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function DetailRow({ label, children, className }: DetailRowProps) {
  return (
    <div className="grid grid-cols-subgrid col-span-2 items-baseline">
      <dt className={cn('flex md:w-56', className)}>{label}</dt>
      <dd>{children ?? '—'}</dd>
    </div>
  );
}
