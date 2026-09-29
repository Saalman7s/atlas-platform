import { ReactNode, useMemo } from 'react';
import Link from 'next/link';
import { I18N_LANGUAGES, Language } from '@/i18n/config';
import { useAuthStore } from '@/store/authStore';
import {
  BetweenHorizontalStart,
  Coffee,
  CreditCard,
  FileText,
  Globe,
  MonitorCog,
  Moon,
  Settings,
  Shield,
  Sun,
  User,
  UserCircle,
  Users,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { useLanguage } from '@/providers/i18n-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

export function DropdownMenuUser({ trigger }: { trigger: ReactNode }) {
  const { t } = useTranslation();
  const { changeLanguage, language } = useLanguage();
  const { theme, setTheme } = useTheme();
  const user = useAuthStore((state) => state.user);
  const avatarVersion = useAuthStore((state) => state.avatarVersion);
  const logout = useAuthStore((state) => state.logout);

  const userFullName = useMemo(
    () =>
      [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() ||
      user?.full_name?.trim() ||
      user?.phone ||
      'کاربر',
    [user],
  );

  const userPhone = user?.phone || '-';
  const resolvedAvatarUrl = user?.avatar_url || '/media/avatars/300-2.png';
  const avatarBase = resolvedAvatarUrl.startsWith('http')
    ? resolvedAvatarUrl
    : toAbsoluteUrl(resolvedAvatarUrl);
  const avatarSrc = user?.avatar_url
    ? `${avatarBase}${avatarBase.includes('?') ? '&' : '?'}v=${avatarVersion}`
    : avatarBase;

  const handleLanguage = (lang: Language) => {
    changeLanguage(lang.code);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" side="bottom" align="end">
        {/* Header */}
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-2">
            <img
              className="w-9 h-9 rounded-full border border-border object-cover object-center"
              src={avatarSrc}
              alt={t('topbar.user.avatar_alt')}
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

        {/* Menu Items */}
        <DropdownMenuItem asChild>
          <Link
            href="/public-profile/profiles/default"
            className="flex items-center gap-2"
          >
            <UserCircle />
            {t('topbar.user.public_profile')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account/home/profile" className="flex items-center gap-2">
            <User />
            {t('topbar.user.my_profile')}
          </Link>
        </DropdownMenuItem>

        {/* My Account Submenu */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="flex items-center gap-2">
            <Settings />
            {t('topbar.user.my_account')}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-48">
            <DropdownMenuItem asChild>
              <Link href="/account/home/profile" className="flex items-center gap-2">
                <Coffee />
                {t('topbar.user.get_started')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/account/home/profile" className="flex items-center gap-2">
                <FileText />
                {t('topbar.user.my_profile')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link
                href="/workspace/billing/plans"
                className="flex items-center gap-2"
              >
                <CreditCard />
                {t('topbar.user.billing')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link
                href="/account/security"
                className="flex items-center gap-2"
              >
                <Shield />
                {t('topbar.user.security')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/workspace/all" className="flex items-center gap-2">
                <Users />
                {t('topbar.user.members_roles')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link
                href="/account/integrations"
                className="flex items-center gap-2"
              >
                <BetweenHorizontalStart />
                {t('topbar.user.integrations')}
              </Link>
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuItem asChild>
          <Link
            href="https://devs.aatilis.ir"
            className="flex items-center gap-2"
          >
            <FileText />
            {t('topbar.user.dev_forum')}
          </Link>
        </DropdownMenuItem>

        {/* Language Submenu with Radio Group */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="flex items-center gap-2 [&_[data-slot=dropdown-menu-sub-trigger-indicator]]:hidden hover:[&_[data-slot=badge]]:border-input data-[state=open]:[&_[data-slot=badge]]:border-input">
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
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-48">
            <DropdownMenuRadioGroup
              value={language.code}
              onValueChange={(value) => {
                const selectedLang = I18N_LANGUAGES.find(
                  (lang) => lang.code === value,
                );
                if (selectedLang) handleLanguage(selectedLang);
              }}
            >
              {I18N_LANGUAGES.map((item) => (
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
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSeparator />

        {/* Footer */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="flex items-center gap-2">
            <MonitorCog />
            حالت نمایش
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-40">
            <DropdownMenuRadioGroup
              value={theme || 'system'}
              onValueChange={(value) => setTheme(value)}
            >
              <DropdownMenuRadioItem
                value="light"
                className="flex items-center gap-2"
              >
                <Sun className="size-4" />
                روشن
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem
                value="dark"
                className="flex items-center gap-2"
              >
                <Moon className="size-4" />
                تاریک
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem
                value="system"
                className="flex items-center gap-2"
              >
                <MonitorCog className="size-4" />
                سیستم
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <div className="p-2 mt-1">
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => {
              logout();
            }}
          >
            {t('topbar.user.logout')}
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
