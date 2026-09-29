'use client';

import { openExternalLink } from '@/lib/eitaa/utils';
import { useEitaa } from '@/providers/eitaa-provider';
import { useEitaaHaptic } from '@/hooks/useEitaaHaptic';
import { ReactNode, MouseEvent } from 'react';

interface ExternalLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  tryInstantView?: boolean;
  withHaptic?: boolean;
  asChild?: boolean;
}

/**
 * کامپوننت لینک خارجی که در محیط ایتا از SDK استفاده می‌کند
 * در محیط عادی مثل یک لینک معمولی کار می‌کند
 */
export function ExternalLink({
  href,
  children,
  className,
  onClick,
  tryInstantView = false,
  withHaptic = true,
  asChild = false,
}: ExternalLinkProps) {
  const { isEitaaEnvironment } = useEitaa();
  const { impactOccurred } = useEitaaHaptic();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (isEitaaEnvironment) {
      e.preventDefault();

      if (withHaptic) {
        impactOccurred('light');
      }

      openExternalLink(href, { tryInstantView });

      // state update را بعد از باز شدن لینک انجام می‌دهیم تا re-render با openLink تداخل نداشته باشد
      if (onClick) {
        setTimeout(onClick, 300);
      }
    } else {
      if (onClick) {
        onClick();
      }
    }

    if (withHaptic && !isEitaaEnvironment) {
      impactOccurred('light');
    }
  };

  return (
    <a
      href={href}
      onClick={handleClick}
      className={className}
      target={isEitaaEnvironment ? undefined : '_blank'}
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}
