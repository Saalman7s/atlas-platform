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
    <div className="flex items-center justify-between flex-wrap grow gap-2.5 pb-5">
      {children}
    </div>
  );
};

export const ToolbarHeading = ({
  children,
  className,
}: ToolbarHeadingProps) => {
  return (
    <div className={cn('flex flex-col flex-wrap gap-px min-w-0 max-w-full', className)}>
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

/**
 * آیا `pathname` زیرمجموعه‌ی `path` است؟ مرزِ سِگمنت رعایت می‌شود تا
 * `/dashboard/personnel-x` با `/dashboard/personnel` جور در نیاید.
 */
function isBreadcrumbPathActive(path: string | undefined, pathname: string): boolean {
  if (!path) return false;
  if (path === '/') return pathname === '/';
  return pathname === path || pathname.startsWith(path.replace(/\/$/, '') + '/');
}

/**
 * عمیق‌ترین آیتمِ منطبق را برمی‌گرداند، نه اولین را.
 *
 * نسخه‌ی قبلی به‌محض رسیدن به اولین آیتمی که مسیرش پیشوند `pathname` بود همان را
 * برمی‌گرداند. چون معمولاً «خانه»/«پیشخوان» با مسیر `/dashboard` سرِ فهرست منوست و
 * پیشوندِ *همه‌ی* صفحات داشبورد هم هست، در هر صفحه‌ای فقط همان یک آیتم نمایش داده
 * می‌شد. حالا بلندترین مسیرِ منطبق برنده می‌شود و فقط اجدادِ خودش در مسیر می‌آیند —
 * همان منطقی که `HeaderBreadcrumb` مصرف‌کننده‌هایش استفاده می‌کنند.
 */
function findBreadcrumb(
  nodes: ToolbarBreadcrumbItem[],
  pathname: string,
): ToolbarBreadcrumbItem[] {
  let best: ToolbarBreadcrumbItem[] = [];
  let bestLength = -1;

  const walk = (items: ToolbarBreadcrumbItem[], trail: ToolbarBreadcrumbItem[]): void => {
    for (const item of items) {
      // آیتم‌های بدون عنوان (مثل heading خالی) پله‌ی مسیر نیستند
      const next = item.title ? [...trail, item] : trail;

      if (
        item.path &&
        isBreadcrumbPathActive(item.path, pathname) &&
        item.path.length > bestLength
      ) {
        bestLength = item.path.length;
        best = next;
      }

      if (item.children && item.children.length > 0) {
        walk(item.children, next);
      }
    }
  };

  walk(nodes, []);
  return best;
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
