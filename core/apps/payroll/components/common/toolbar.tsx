'use client';

import { Fragment, ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { MENU_SIDEBAR } from '@/config/menu.config';
import { MenuItem } from '@/config/types';
import { cn } from '@/lib/utils';
import { useMenu } from '@/hooks/use-menu';

export interface ToolbarActionsProps { children?: ReactNode; }
export interface ToolbarProps { children?: ReactNode; }
export interface ToolbarTitleProps { children: ReactNode; className?: string; }
export interface ToolbarHeadingProps { className?: string; children?: ReactNode; title?: string | ReactNode; description?: string | ReactNode; }

export function Toolbar({ children }: ToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-5 pb-7.5">
      {children}
    </div>
  );
}

export function ToolbarActions({ children }: ToolbarActionsProps) {
  return <div className="flex items-center gap-2.5">{children}</div>;
}

export function ToolbarBreadcrumbs() {
  const pathname = usePathname();
  const { getBreadcrumb, isActive } = useMenu(pathname);
  const items: MenuItem[] = getBreadcrumb(MENU_SIDEBAR);

  if (items.length === 0) return null;

  return (
    <div className="flex items-center gap-1.25 text-xs lg:text-sm font-medium mb-2.5 lg:mb-0">
      <div className="flex items-center gap-1">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const active = item.path ? isActive(item.path) : false;
          return (
            <Fragment key={index}>
              {item.path ? (
                <Link
                  href={item.path}
                  className={cn(
                    'flex items-center gap-1',
                    active ? 'text-foreground' : 'text-muted-foreground hover:text-primary',
                  )}
                >
                  {item.title}
                </Link>
              ) : (
                <span className={cn(isLast ? 'text-foreground' : 'text-muted-foreground')}>
                  {item.title}
                </span>
              )}
              {!isLast && <ChevronLeft className="size-3.5 text-muted-foreground" />}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

export function ToolbarHeading({ title, description, className, children }: ToolbarHeadingProps) {
  const pathname = usePathname();
  const { getCurrentItem } = useMenu(pathname);
  const item = getCurrentItem(MENU_SIDEBAR);

  if (children) {
    return <div className={cn('flex flex-col justify-center gap-2', className)}>{children}</div>;
  }

  return (
    <div className={cn('flex flex-col justify-center gap-2', className)}>
      <h1 className="text-xl font-medium leading-none text-foreground">
        {title || item?.title || ''}
      </h1>
      {description && (
        <div className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
          {description}
        </div>
      )}
    </div>
  );
}

export function ToolbarTitle({ children, className }: ToolbarTitleProps) {
  return (
    <h1 className={cn('text-xl font-medium leading-none text-foreground', className)}>
      {children}
    </h1>
  );
}
