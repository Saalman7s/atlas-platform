'use client';

import { JSX, useCallback, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { MENU_SIDEBAR } from '@/config/menu.config';
import { MenuConfig, MenuItem } from '@/config/types';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useAccessStore } from '@/store/accessStore';
import { useWorkspaceCapabilities } from '@/hooks/use-workspace-capabilities';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import { appToast } from '@/components/common/app-toast';
import { LockIcon } from 'lucide-react';
import {
  AccordionMenu,
  AccordionMenuClassNames,
  AccordionMenuGroup,
  AccordionMenuItem,
  AccordionMenuLabel,
  AccordionMenuSub,
  AccordionMenuSubContent,
  AccordionMenuSubTrigger,
} from '@/components/ui/accordion-menu';
import { Badge } from '@/components/ui/badge';

export function SidebarMenu() {
  const pathname = usePathname();
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const permissions = useAccessStore((state) => state.permissions);
  const fetchAccess = useAccessStore((state) => state.fetchAccess);
  const isAdmin = useAccessStore((state) => state.isAdmin);
  const { canAccess, activeWorkspaceId, isSubscriptionExpired } = useWorkspaceCapabilities();
  const { startLoading } = useNavigationLoading();

  useEffect(() => {
    if (user && token) {
      fetchAccess();
    }
  }, [user, token, fetchAccess]);

  const matchPath = useCallback(
    (path: string): boolean =>
      path === pathname || (path.length > 1 && pathname.startsWith(path)),
    [pathname],
  );

  const filterMenuByAccess = useCallback(
    (items: MenuConfig): MenuConfig => {
      const filtered: MenuConfig = [];
      let pendingHeading: MenuItem | null = null;

      const pushItem = (item: MenuItem) => {
        if (pendingHeading) {
          filtered.push(pendingHeading);
          pendingHeading = null;
        }
        filtered.push(item);
      };

      items.forEach((item) => {
        if (item.heading) {
          if (item.requiresPermission && !permissions.includes(item.requiresPermission)) {
            pendingHeading = null;
          } else if (item.requiresAdmin && !isAdmin && !user?.is_admin) {
            pendingHeading = null;
          } else {
            pendingHeading = item;
          }
          return;
        }

        if (item.requiresAdmin && !isAdmin && !user?.is_admin) {
          return;
        }

        if (item.hideFromMenu) {
          return;
        }

        if (item.requiresPermission && !permissions.includes(item.requiresPermission)) {
          return;
        }

        if (item.children) {
          const children = filterMenuByAccess(item.children);
          if (children.length === 0) {
            return;
          }
          pushItem({ ...item, children });
          return;
        }

        pushItem(item);
      });

      return filtered;
    },
    [isAdmin, user?.is_admin, permissions],
  );

  const menuItems = useMemo(
    () => filterMenuByAccess(MENU_SIDEBAR),
    [filterMenuByAccess],
  );

  const showUpgradeToast = useCallback(() => {
    const editPath = activeWorkspaceId ? `/workspace/${activeWorkspaceId}/edit` : '/workspace/all';
    appToast({
      title: 'این قابلیت در محیط کاری فعلی موجود نیست',
      description: `برای استفاده از این قابلیت، محیط کاری خود را ارتقا دهید.`,
      variant: 'warning',
      duration: 5000,
      actionLabel: 'ارتقای محیط کاری',
      actionHref: editPath,
    });
  }, [activeWorkspaceId]);

  const showRenewToast = useCallback(() => {
    appToast({
      title: 'اشتراک شما منقضی شده است',
      description: 'برای استفاده از این بخش، بسته خود را تمدید یا ارتقا دهید.',
      variant: 'warning',
      duration: 5000,
      actionLabel: 'مشاهده پلن‌ها',
      actionHref: '/workspace/billing/plans',
    });
  }, []);

  // مسیرهایی که حتی با اشتراک منقضی هم باز می‌مانند (هم‌راستا با (protected)/layout.tsx)
  const isBillingExempt = useCallback(
    (path?: string) => !!path && (path === '/workspace/billing' || path.startsWith('/workspace/billing/')),
    [],
  );

  const classNames: AccordionMenuClassNames = {
    root: 'lg:ps-1 space-y-3',
    group: 'gap-px',
    label:
      'uppercase text-xs font-medium text-muted-foreground/70 pt-2.25 pb-px',
    separator: '',
    item: 'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
    sub: '',
    subTrigger:
      'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
    subContent: 'py-0',
    indicator: '',
  };

  const buildMenu = (items: MenuConfig): JSX.Element[] => {
    return items.map((item: MenuItem, index: number) => {
      if (item.heading) {
        return buildMenuHeading(item, index);
      } else if (item.disabled) {
        return buildMenuItemRootDisabled(item, index);
      } else if (
        isSubscriptionExpired &&
        !item.children &&
        item.path &&
        !isBillingExempt(item.path)
      ) {
        return buildMenuItemChildLocked(item, index, 0, showRenewToast);
      } else {
        return buildMenuItemRoot(item, index);
      }
    });
  };

  const buildMenuItemRoot = (item: MenuItem, index: number): JSX.Element => {
    if (item.children) {
      return (
        <AccordionMenuSub key={index} value={item.path || `root-${index}`}>
          <AccordionMenuSubTrigger className="text-sm font-medium">
            {item.icon && <item.icon data-slot="accordion-menu-icon" />}
            <span data-slot="accordion-menu-title">{t(item.title || '')}</span>
          </AccordionMenuSubTrigger>
          <AccordionMenuSubContent
            type="single"
            collapsible
            parentValue={item.path || `root-${index}`}
            className="ps-6"
          >
            <AccordionMenuGroup>
              {buildMenuItemChildren(item.children, 1)}
            </AccordionMenuGroup>
          </AccordionMenuSubContent>
        </AccordionMenuSub>
      );
    } else {
      return (
        <AccordionMenuItem
          key={index}
          value={item.path || ''}
          className="text-sm font-medium"
        >
          <Link
            href={item.path || '#'}
            className="flex items-center grow gap-2"
            onClick={() => startLoading()}
          >
            {item.icon && <item.icon data-slot="accordion-menu-icon" />}
            <span data-slot="accordion-menu-title">{t(item.title || '')}</span>
          </Link>
        </AccordionMenuItem>
      );
    }
  };

  const buildMenuItemRootDisabled = (
    item: MenuItem,
    index: number,
  ): JSX.Element => {
    return (
      <div
        key={index}
        className="flex items-center gap-2 px-3 h-8 text-sm font-medium text-muted-foreground/60 cursor-not-allowed select-none rounded-md"
      >
        {item.icon && <item.icon className="size-4 opacity-50" />}
        <span className="opacity-50">{t(item.title || '')}</span>
        <Badge variant="secondary" size="sm" className="ms-auto opacity-70">
          {t('common.coming_soon.badge')}
        </Badge>
      </div>
    );
  };

  const buildMenuItemChildren = (
    items: MenuConfig,
    level: number = 0,
  ): JSX.Element[] => {
    return items.map((item: MenuItem, index: number) => {
      if (item.disabled) {
        return buildMenuItemChildDisabled(item, index, level);
      } else if (item.requiresWorkspaceType && !canAccess(item.requiresWorkspaceType)) {
        return buildMenuItemChildLocked(item, index, level);
      } else if (
        isSubscriptionExpired &&
        !item.children &&
        item.path &&
        !isBillingExempt(item.path)
      ) {
        return buildMenuItemChildLocked(item, index, level, showRenewToast);
      } else {
        return buildMenuItemChild(item, index, level);
      }
    });
  };

  const buildMenuItemChild = (
    item: MenuItem,
    index: number,
    level: number = 0,
  ): JSX.Element => {
    if (item.children) {
      return (
        <AccordionMenuSub
          key={index}
          value={item.path || `child-${level}-${index}`}
        >
          <AccordionMenuSubTrigger className="text-[13px]">
            {item.collapse ? (
              <span className="text-muted-foreground">
                <span className="hidden [[data-state=open]>span>&]:inline">
                  {t(item.collapseTitle!)}
                </span>
                <span className="inline [[data-state=open]>span>&]:hidden">
                  {t(item.expandTitle!)}
                </span>
              </span>
            ) : (
              t(item.title || '')
            )}
          </AccordionMenuSubTrigger>
          <AccordionMenuSubContent
            type="single"
            collapsible
            parentValue={item.path || `child-${level}-${index}`}
            className={cn(
              'ps-4',
              !item.collapse && 'relative',
              !item.collapse && (level > 0 ? '' : ''),
            )}
          >
            <AccordionMenuGroup>
              {buildMenuItemChildren(
                item.children,
                item.collapse ? level : level + 1,
              )}
            </AccordionMenuGroup>
          </AccordionMenuSubContent>
        </AccordionMenuSub>
      );
    } else {
      return (
        <AccordionMenuItem
          key={index}
          value={item.path || ''}
          className="text-[13px]"
        >
          <Link href={item.path || '#'} onClick={() => startLoading()}>{t(item.title || '')}</Link>
        </AccordionMenuItem>
      );
    }
  };

  const buildMenuItemChildDisabled = (
    item: MenuItem,
    index: number,
    level: number = 0,
  ): JSX.Element => {
    return (
      <div
        key={index}
        className="flex items-center gap-2 px-3 h-8 text-[13px] text-muted-foreground/60 cursor-not-allowed select-none rounded-md"
      >
        <span className="opacity-50">{t(item.title || '')}</span>
        <Badge variant="secondary" size="sm" className="ms-auto opacity-70">
          {t('common.coming_soon.badge')}
        </Badge>
      </div>
    );
  };

  const buildMenuItemChildLocked = (
    item: MenuItem,
    index: number,
    level: number = 0,
    onLockedClick: () => void = showUpgradeToast,
  ): JSX.Element => {
    return (
      <div
        key={index}
        className="flex items-center gap-2 px-3 h-8 text-[13px] text-muted-foreground/50 cursor-pointer select-none rounded-md hover:text-muted-foreground transition-colors"
        onClick={onLockedClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onLockedClick()}
      >
        <span className="opacity-60">{t(item.title || '')}</span>
        <LockIcon className="ms-auto size-3 opacity-50" />
      </div>
    );
  };

  const buildMenuHeading = (item: MenuItem, index: number): JSX.Element => {
    return (
      <AccordionMenuLabel key={index}>{t(item.heading || '')}</AccordionMenuLabel>
    );
  };

  return (
    <div className="flex grow shrink-0 py-5 px-5">
      <AccordionMenu
        selectedValue={pathname}
        matchPath={matchPath}
        type="single"
        collapsible
        classNames={classNames}
      >
        {buildMenu(menuItems)}
      </AccordionMenu>
    </div>
  );
}
