import { ReactNode, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { I18N_LANGUAGES, Language } from '@/i18n/config';
import { useAuthStore } from '@/store/authStore';
import { DEFAULT_AVATAR_URL } from '@/lib/constants';
import {
  BellRing,
  ChevronDown,
  Gift,
  Globe,
  LogOut,
  MonitorCog,
  Moon,
  Shield,
  SlidersHorizontal,
  Sun,
  UserCog,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { Collapsible as RadixCollapsible } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { useEitaa } from '@/providers/eitaa-provider';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/providers/i18n-provider';
import { UserAvatar } from '@/components/common/user-avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function useIsMiniAppWebview(): boolean {
  const { isEitaaEnvironment } = useEitaa();
  const [isKnownMiniApp, setIsKnownMiniApp] = useState(false);

  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    setIsKnownMiniApp(/rubika|bale/i.test(navigator.userAgent));
  }, []);

  return isEitaaEnvironment || isKnownMiniApp;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return isMobile;
}

interface SubMenuProps {
  trigger: ReactNode;
  triggerClassName?: string;
  subClassName?: string;
  children: ReactNode;
}

function SubMenu({
  trigger,
  triggerClassName,
  subClassName,
  children,
}: SubMenuProps) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);

  if (isMobile) {
    return (
      <RadixCollapsible.Root open={open} onOpenChange={setOpen}>
        <RadixCollapsible.Trigger
          className={cn(
            'flex w-full cursor-default gap-2 select-none items-center rounded-md px-2 py-1.5 text-sm outline-hidden',
            'hover:bg-accent hover:text-foreground',
            '[&>svg]:pointer-events-none [&_svg:not([role=img]):not([class*=text-])]:opacity-60 [&>svg]:size-4 [&>svg]:shrink-0',
            triggerClassName,
          )}
        >
          {trigger}
          <ChevronDown
            className={cn(
              'ms-auto size-3.5 transition-transform duration-200',
              open && 'rotate-180',
            )}
          />
        </RadixCollapsible.Trigger>
        <RadixCollapsible.Content className="overflow-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-top-1 data-[state=open]:slide-in-from-top-1">
          <div
            className={cn(
              'mt-0.5 ms-4 border-s border-border ps-2',
              subClassName,
            )}
          >
            {children}
          </div>
        </RadixCollapsible.Content>
      </RadixCollapsible.Root>
    );
  }

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger
        className={cn('flex items-center gap-2', triggerClassName)}
      >
        {trigger}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className={subClassName}>
        {children}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

export function UserDropdownMenu({ trigger }: { trigger: ReactNode }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { user, logout, avatarVersion } = useAuthStore();
  const { changeLanguage, language } = useLanguage();
  const { theme, setTheme } = useTheme();
  const isMiniAppWebview = useIsMiniAppWebview();

  const userFullName = useMemo(
    () =>
      [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() ||
      user?.full_name?.trim() ||
      user?.phone ||
      'کاربر',
    [user],
  );
  const userPhone = user?.phone || '-';
  const resolvedAvatarUrl = user?.avatar_url || DEFAULT_AVATAR_URL;
  const avatarSrc = user?.avatar_url
    ? `${resolvedAvatarUrl}${resolvedAvatarUrl.includes('?') ? '&' : '?'}v=${avatarVersion}`
    : resolvedAvatarUrl;

  const handleLanguage = (lang: Language) => {
    changeLanguage(lang.code);
  };

  const handleLogout = async () => {
    if (isMiniAppWebview) return;
    await logout();
    router.push('/signin');
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" side="bottom" align="end">
        {/* Header */}
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-2">
            <UserAvatar
              src={avatarSrc}
              name={userFullName}
              size="sm"
              className=""
            />
            <div className="flex flex-col">
              <Link
                href="/account/home/profile"
                className="text-sm text-mono hover:text-primary font-semibold"
              >
                {userFullName}
              </Link>
              <Link
                href="/account/home/profile"
                className="text-xs text-muted-foreground hover:text-primary"
              >
                {userPhone}
              </Link>
            </div>
          </div>
          <Badge variant="primary" appearance="light" size="sm">
            {t('topbar.user.badge_pro')}
          </Badge>
        </div>

        <DropdownMenuSeparator />

        {/* Menu Items — account items flattened to root, synced with sidebar's حساب کاربری */}
        <DropdownMenuItem asChild>
          <Link href="/account/home/profile" className="flex items-center gap-2">
            <UserCog />
            پروفایل
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account/security/overview" className="flex items-center gap-2">
            <Shield />
            امنیت
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="group">
          <Link href="/account/referral" className="flex items-center gap-2">
            <span className="flex items-center justify-center size-6 rounded-md bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Gift className="size-3.5 text-current" />
            </span>
            <span className="flex-1">معرفی دوستان</span>
            <Badge variant="primary" appearance="light" size="sm">
              پاداش
            </Badge>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account/notifications" className="flex items-center gap-2">
            <BellRing />
            اعلان‌ها
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account/appearance" className="flex items-center gap-2">
            <SlidersHorizontal />
            ظاهر
          </Link>
        </DropdownMenuItem>

        {/* Language Submenu with Radio Group */}
        <SubMenu
          trigger={
            <>
              <Globe />
              <span className="flex items-center justify-between gap-2 grow relative">
                {t('topbar.user.language')}
                <Badge
                  variant="outline"
                  className="absolute end-0 top-1/2 -translate-y-1/2"
                >
                  {language.name}
                  <img
                    src={language.flag}
                    className="w-3.5 h-3.5 rounded-full"
                    alt={language.name}
                  />
                </Badge>
              </span>
            </>
          }
          triggerClassName="[&_[data-slot=dropdown-menu-sub-trigger-indicator]]:hidden hover:[&_[data-slot=badge]]:border-input data-[state=open]:[&_[data-slot=badge]]:border-input"
          subClassName="w-48"
        >
          <DropdownMenuRadioGroup
            value={language.code}
            onValueChange={(value) => {
              const selectedLang = I18N_LANGUAGES.find(
                (lang) => lang.code === value,
              );
              if (selectedLang) handleLanguage(selectedLang);
            }}
          >
            {I18N_LANGUAGES.filter((item) => item.code === 'fa').map((item) => (
              <DropdownMenuRadioItem
                key={item.code}
                value={item.code}
                className="flex items-center gap-2"
              >
                <img
                  src={item.flag}
                  className="w-4 h-4 rounded-full"
                  alt={item.name}
                />
                <span>{item.name}</span>
              </DropdownMenuRadioItem>
            ))}
            {I18N_LANGUAGES.filter((item) => item.code !== 'fa').map((item) => (
              <div
                key={item.code}
                className="flex items-center gap-2 px-2 py-1.5 text-sm text-muted-foreground/50 cursor-not-allowed select-none rounded-sm"
              >
                <img
                  src={item.flag}
                  className="w-4 h-4 rounded-full opacity-40"
                  alt={item.name}
                />
                <span className="opacity-50">{item.name}</span>
                <Badge
                  variant="secondary"
                  size="sm"
                  className="ms-auto opacity-60"
                >
                  {t('common.coming_soon.badge')}
                </Badge>
              </div>
            ))}
          </DropdownMenuRadioGroup>
        </SubMenu>

        <DropdownMenuSeparator />

        {/* حالت نمایش — سه باکس کنار هم */}
        <div className="px-2 py-2">
          <div className="px-1 pb-1.5 text-xs text-muted-foreground">
            حالت نمایش
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { value: 'light', label: 'روشن', icon: Sun },
                { value: 'dark', label: 'تاریک', icon: Moon },
                { value: 'system', label: 'سیستم', icon: MonitorCog },
              ] as const
            ).map((opt) => {
              const isActive = (theme || 'system') === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-xs transition-colors',
                    isActive
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-input text-muted-foreground hover:bg-accent hover:text-foreground',
                  )}
                >
                  <opt.icon className="size-4" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-2 mt-1">
          {isMiniAppWebview ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="block">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5"
                    disabled
                  >
                    <LogOut className="size-4" />
                    {t('topbar.user.logout')}
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                از داخل اپ ایتا/بله/روبیکا وارد شده‌اید؛ خروج از اینجا امکان‌پذیر نیست.
              </TooltipContent>
            </Tooltip>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-1.5"
              onClick={() => {
                void handleLogout();
              }}
            >
              <LogOut className="size-4" />
              {t('topbar.user.logout')}
            </Button>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
