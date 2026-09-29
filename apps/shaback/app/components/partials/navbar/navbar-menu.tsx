'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, LockIcon } from 'lucide-react';
import { MenuConfig, MenuItem } from '@/config/types';
import { cn } from '@/lib/utils';
import { useMenu } from '@/hooks/use-menu';
import { useTranslation } from 'react-i18next';
import { useWorkspaceCapabilities } from '@/hooks/use-workspace-capabilities';
import { appToast } from '@/components/common/app-toast';
import { useCallback } from 'react';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from '@/components/ui/menubar';

const NavbarMenu = ({ items }: { items: MenuConfig }) => {
  const pathname = usePathname();
  const { t } = useTranslation();
  const { isActive, hasActiveChild } = useMenu(pathname);
  const { canAccess, activeWorkspaceId } = useWorkspaceCapabilities();

  const showUpgradeToast = useCallback(() => {
    const editPath = activeWorkspaceId ? `/workspace/${activeWorkspaceId}/edit` : '/workspace/all';
    appToast({
      title: 'این قابلیت در محیط کاری فعلی موجود نیست',
      description: 'برای استفاده از این قابلیت، محیط کاری خود را ارتقا دهید.',
      variant: 'warning',
      duration: 5000,
      actionLabel: 'ارتقای محیط کاری',
      actionHref: editPath,
    });
  }, [activeWorkspaceId]);

  const buildMenu = (items: MenuConfig) => {
    return items.map((item, index) => {
      if (item.children) {
        return (
          <MenubarMenu key={index}>
            <MenubarTrigger
              className={cn(
                'flex items-center gap-1.5 px-3 py-3.5 text-sm text-secondary-foreground',
                'rounded-none border-b-2 border-transparent bg-transparent!',
                'hover:text-primary hover:bg-transparent',
                'focus:text-primary focus:bg-transparent',
                'data-[state=open]:bg-transparent data-[state=open]:text-primary',
                'data-[here=true]:text-primary data-[here=true]:border-primary',
              )}
              data-active={isActive(item.path) || undefined}
              data-here={hasActiveChild(item.children) || undefined}
            >
              {t(item.title || '')}
              <ChevronDown className="ms-auto size-3.5" />
            </MenubarTrigger>
            <MenubarContent className="min-w-[175px]">
              {buildSubMenu(item.children)}
            </MenubarContent>
          </MenubarMenu>
        );
      } else {
        return (
          <MenubarMenu key={index}>
            <MenubarTrigger
              asChild
              className={cn(
                'flex items-center px-2 py-3.5 text-sm text-secondary-foreground px-3',
                'rounded-none border-b-2 border-transparent bg-transparent!',
                'hover:text-primary hover:bg-transparent',
                'focus:text-primary focus:bg-transparent',
                'data-[active=true]:text-primary data-[active=true]:border-primary',
              )}
            >
              <Link
                href={item.path || ''}
                data-active={isActive(item.path) || undefined}
                data-here={hasActiveChild(item.children) || undefined}
              >
                {t(item.title || '')}
              </Link>
            </MenubarTrigger>
          </MenubarMenu>
        );
      }
    });
  };

  const buildSubMenu = (items: MenuConfig) => {
    return items.map((item: MenuItem, index) => {
      if (item.requiresWorkspaceType && !canAccess(item.requiresWorkspaceType)) {
        const handleLockedClick = (e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          showUpgradeToast();
        };
        
        return (
          <MenubarItem
            key={index}
            className="gap-2 text-muted-foreground/60 cursor-pointer"
            onClick={showUpgradeToast}
            onSelect={(e) => {
              e.preventDefault();
            }}
          >
            <span className="opacity-60">{t(item.title || '')}</span>
            <LockIcon className="ms-auto size-3 opacity-50" />
          </MenubarItem>
        );
      }

      if (item.children) {
        return (
          <MenubarSub key={index}>
            <MenubarSubTrigger
              data-active={isActive(item.path) || undefined}
              data-here={hasActiveChild(item.children) || undefined}
            >
              <span>{t(item.title || '')}</span>
            </MenubarSubTrigger>
            <MenubarSubContent className="min-w-[175px]">
              {buildSubMenu(item.children)}
            </MenubarSubContent>
          </MenubarSub>
        );
      } else {
        const handleClick = (e: React.MouseEvent) => {
          if (item.requiresWorkspaceType && !canAccess(item.requiresWorkspaceType)) {
            e.preventDefault();
            e.stopPropagation();
            showUpgradeToast();
          }
        };
        
        return (
          <MenubarItem
            key={index}
            asChild
            onClick={handleClick}
            data-active={isActive(item.path) || undefined}
            data-here={hasActiveChild(item.children) || undefined}
          >
            <Link href={item.path || ''}>{t(item.title || '')}</Link>
          </MenubarItem>
        );
      }
    });
  };

  return (
    <div className="grid">
      <div className="kt-scrollable-x-auto">
        <Menubar className="flex items-stretch gap-3 border-none bg-transparent p-0 h-auto">
          {buildMenu(items)}
        </Menubar>
      </div>
    </div>
  );
};

export { NavbarMenu };
