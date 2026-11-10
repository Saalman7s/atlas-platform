// Source: apps/barname/app/dashboard/dispatch/page.tsx:23-31 — the inline
// `<Alert variant="warning"><AlertDescription>…</AlertDescription></Alert>` banner that said
// «this capability is built but not switched on for you», repeated verbatim in
// app/dashboard/import/page.tsx. Metronic's own alert markup is
// vendor/metronic/metronic-tailwind-html-demos/dist/html/components/alert.html; this is that
// component with nothing added but a name.
//
// 🔴 The message is a **prop**, not an i18n lookup inside this component, for two reasons:
//   • rule ۱۳ — no Persian in this package.
//   • hydration. The first consumers render this banner from **server** components; a
//     `useTranslation()` call on that path emits the English fallback during SSR and the Persian
//     string after hydration, which React reports as a text-content mismatch and the user sees as
//     a flash of English. A prop is resolved on the server, once.
// `DEFAULT_MESSAGE` is used only when the consumer passes nothing.
import { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Alert, AlertContent, AlertDescription, AlertIcon, AlertTitle } from '../ui/alert';
import { KeenIcon } from '../ui/keenicons';

const DEFAULT_MESSAGE =
  'This capability is included in your plan but has not been enabled for your account yet. Enabling it later costs nothing.';

export interface FeatureNotEnabledNoticeProps {
  /** Optional heading above the message. Omitted = message only, as the first consumers render it. */
  title?: ReactNode;
  /** The message. Falls back to an English default only when the consumer passes nothing. */
  children?: ReactNode;
  /** KeenIcon name for a leading icon. Omitted = no icon, matching the source banner. */
  icon?: string;
  /** Spacing is the caller's: the source banner carried `mt-4` on one page and `mt-4 mb-2` on the
   * other, because each sits in a different place in its page's vertical rhythm. */
  className?: string;
}

export function FeatureNotEnabledNotice({ title, children, icon, className }: FeatureNotEnabledNoticeProps) {
  return (
    <Alert variant="warning" className={cn(className)}>
      {icon ? (
        <AlertIcon>
          <KeenIcon icon={icon} />
        </AlertIcon>
      ) : null}
      {/* `AlertContent` is what gives the title its `font-semibold` and the pair its spacing; with
          no title the description is a direct child, exactly as the source banner had it. */}
      {title ? (
        <AlertContent>
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription>{children ?? DEFAULT_MESSAGE}</AlertDescription>
        </AlertContent>
      ) : (
        <AlertDescription>{children ?? DEFAULT_MESSAGE}</AlertDescription>
      )}
    </Alert>
  );
}
