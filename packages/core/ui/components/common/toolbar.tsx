import { Fragment, ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface ToolbarActionsProps {
  children?: ReactNode;
}

export interface ToolbarProps {
  children?: ReactNode;
}

export interface ToolbarTitleProps {
  children: ReactNode;
  className?: string;
}

export interface ToolbarHeadingProps {
  className?: string;
  children: ReactNode;
}

export const Toolbar = ({ children }: ToolbarProps) => {
  return (
    <div className="flex items-center justify-between grow gap-2.5 pb-5">
      {children}
    </div>
  );
};

export const ToolbarHeading = ({
  children,
  className,
}: ToolbarHeadingProps) => {
  return (
    <div className={cn('flex flex-col flex-wrap gap-px', className)}>
      {children}
    </div>
  );
};

export const ToolbarTitle = ({ className, children }: ToolbarTitleProps) => {
  return (
    <h1 className={cn('font-semibold text-foreground text-lg', className)}>
      {children}
    </h1>
  );
};

export const ToolbarActions = ({ children }: ToolbarActionsProps) => {
  return (
    <div className="flex items-center flex-wrap gap-1.5 lg:gap-3.5">
      {children}
    </div>
  );
};

export interface ToolbarBreadcrumbItem {
  title?: string;
  path?: string;
  children?: ToolbarBreadcrumbItem[];
}

export interface ToolbarBreadcrumbsProps {
  items: ToolbarBreadcrumbItem[];
}

function isBreadcrumbPathActive(path: string | undefined, pathname: string): boolean {
  if (path && path === '/') {
    return path === pathname;
  }
  return !!path && pathname.startsWith(path);
}

function findBreadcrumb(
  nodes: ToolbarBreadcrumbItem[],
  pathname: string,
  breadcrumb: ToolbarBreadcrumbItem[] = [],
): ToolbarBreadcrumbItem[] {
  for (const item of nodes) {
    const currentBreadcrumb = [...breadcrumb, item];

    if (item.path && isBreadcrumbPathActive(item.path, pathname)) {
      return currentBreadcrumb;
    }

    if (item.children && item.children.length > 0) {
      const childBreadcrumb = findBreadcrumb(item.children, pathname, currentBreadcrumb);
      if (childBreadcrumb.length > currentBreadcrumb.length) {
        return childBreadcrumb;
      }
    }
  }
  return breadcrumb;
}

export const ToolbarBreadcrumbs = ({ items }: ToolbarBreadcrumbsProps) => {
  const pathname = usePathname();
  const breadcrumb = findBreadcrumb(items, pathname);

  if (breadcrumb.length === 0) return null;

  return (
    <div className="flex items-center gap-1.25 text-xs lg:text-sm font-medium mb-2.5 lg:mb-0">
      <div className="flex items-center gap-1">
        {breadcrumb.map((item, index) => {
          const isLast = index === breadcrumb.length - 1;
          const active = item.path ? isBreadcrumbPathActive(item.path, pathname) : false;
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
};
