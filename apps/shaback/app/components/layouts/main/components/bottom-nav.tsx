'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import {
  FileText,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  MessageSquare,
  Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import { useWorkspaceCapabilities } from '@/hooks/use-workspace-capabilities';
import { appToast } from '@/components/common/app-toast';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { SidebarMenu } from './sidebar-menu';
import { SubscriptionStatusWidget } from './subscription-status-widget';

interface NavItem {
  key: string;
  title: string;
  path: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', title: 'داشبورد', path: '/dashboard', icon: LayoutDashboard },
  { key: 'posts', title: 'پست‌ها', path: '/posts/all', icon: FileText },
  { key: 'channels', title: 'کانال‌ها', path: '/channels/all', icon: MessageSquare },
];

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useTranslation();
  const { startLoading } = useNavigationLoading();
  const { isSubscriptionExpired } = useWorkspaceCapabilities();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  useEffect(() => {
    setIsMoreOpen(false);
  }, [pathname]);

  const matchPath = (path: string): boolean =>
    path === pathname || (path.length > 1 && pathname.startsWith(path));

  const [before, after] = [NAV_ITEMS.slice(0, 2), NAV_ITEMS.slice(2)];

  const showRenewToast = () => {
    appToast({
      title: 'اشتراک شما منقضی شده است',
      description: 'برای استفاده از این بخش، بسته خود را تمدید یا ارتقا دهید.',
      variant: 'warning',
      duration: 5000,
      actionLabel: 'مشاهده پلن‌ها',
      actionHref: '/workspace/billing/plans',
    });
  };

  const renderItem = (item: NavItem) => {
    const active = matchPath(item.path);

    if (isSubscriptionExpired) {
      return (
        <button
          key={item.key}
          type="button"
          onClick={showRenewToast}
          className="relative flex flex-1 flex-col items-center justify-center gap-1 py-2"
        >
          <item.icon className="relative z-10 size-5 text-muted-foreground/40" />
          <span className="relative z-10 flex items-center gap-0.5 text-[10.5px] font-medium text-muted-foreground/40">
            {t(item.title, item.title)}
            <LockKeyhole className="size-2.5" />
          </span>
        </button>
      );
    }

    return (
      <Link
        key={item.key}
        href={item.path}
        onClick={() => startLoading()}
        className="relative flex flex-1 flex-col items-center justify-center gap-1 py-2"
      >
        {active && (
          <motion.span
            layoutId="bottom-nav-active-pill"
            className="absolute inset-1 rounded-xl bg-primary/10"
            transition={{ type: 'spring', stiffness: 500, damping: 35 }}
          />
        )}
        <item.icon
          className={cn(
            'relative z-10 size-5 transition-colors',
            active ? 'text-primary' : 'text-muted-foreground',
          )}
        />
        <span
          className={cn(
            'relative z-10 text-[10.5px] font-medium transition-colors',
            active ? 'text-primary' : 'text-muted-foreground',
          )}
        >
          {t(item.title, item.title)}
        </span>
      </Link>
    );
  };

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-20 lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-3 mb-3 flex items-center rounded-2xl border border-border/60 bg-background/70 shadow-lg shadow-black/5 backdrop-blur-xl supports-backdrop-filter:bg-background/60">
          {before.map(renderItem)}

          <div className="flex flex-1 items-center justify-center">
            {isSubscriptionExpired ? (
              <button
                type="button"
                onClick={showRenewToast}
                aria-label="پست جدید"
                className="-mt-6 flex size-13 items-center justify-center rounded-full bg-muted text-muted-foreground/50 shadow-lg shadow-black/5 transition-transform active:scale-95"
              >
                <LockKeyhole className="size-5" />
              </button>
            ) : (
              <Link
                href="/posts/create"
                onClick={() => startLoading()}
                aria-label="پست جدید"
                className="-mt-6 flex size-13 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-transform active:scale-95"
              >
                <Plus className="size-6" />
              </Link>
            )}
          </div>

          {after.map(renderItem)}

          <button
            type="button"
            onClick={() => setIsMoreOpen(true)}
            className="relative flex flex-1 flex-col items-center justify-center gap-1 py-2"
          >
            <Menu className="size-5 text-muted-foreground" />
            <span className="text-[10.5px] font-medium text-muted-foreground">
              بیشتر
            </span>
          </button>
        </div>
      </nav>

      <Sheet open={isMoreOpen} onOpenChange={setIsMoreOpen}>
        <SheetContent className="p-0 gap-0 w-[275px]" side="right" close={false}>
          <SheetHeader className="p-0 space-y-0">
            <SheetTitle className="sr-only">منوی ناوبری</SheetTitle>
          </SheetHeader>
          <SheetBody className="p-0 overflow-y-auto">
            <SubscriptionStatusWidget />
            <SidebarMenu />
          </SheetBody>
        </SheetContent>
      </Sheet>
    </>
  );
}
