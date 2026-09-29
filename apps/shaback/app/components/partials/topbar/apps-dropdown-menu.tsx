'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';

interface DropdownAppsItem {
  logo: string;
  title: string;
  description: string;
  checkbox: boolean;
}

export function AppsDropdownMenu({ trigger }: { trigger: ReactNode }) {
  const { t } = useTranslation();
  const items: DropdownAppsItem[] = [
    {
      logo: 'jira.svg',
      title: 'topbar.apps.items.jira.title',
      description: 'topbar.apps.items.jira.description',
      checkbox: false,
    },
    {
      logo: 'inferno.svg',
      title: 'topbar.apps.items.inferno.title',
      description: 'topbar.apps.items.inferno.description',
      checkbox: true,
    },
    {
      logo: 'evernote.svg',
      title: 'topbar.apps.items.evernote.title',
      description: 'topbar.apps.items.evernote.description',
      checkbox: true,
    },
    {
      logo: 'gitlab.svg',
      title: 'topbar.apps.items.gitlab.title',
      description: 'topbar.apps.items.gitlab.description',
      checkbox: false,
    },
    {
      logo: 'google-webdev.svg',
      title: 'topbar.apps.items.google_webdev.title',
      description: 'topbar.apps.items.google_webdev.description',
      checkbox: true,
    },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-[325px] p-0" side="bottom" align="end">
        <div className="flex items-center justify-between gap-2.5 text-xs text-secondary-foreground font-medium px-5 py-3 border-b border-b-border">
          <span>{t('topbar.apps.title')}</span>
          <span>{t('topbar.apps.enabled')}</span>
        </div>
        <div className="flex flex-col scrollable-y-auto max-h-[400px] divide-y divide-border">
          {items.map((item, index) => (
            <div
              key={index}
              className="flex items-center justify-between flex-wrap gap-2 px-5 py-3.5"
            >
              <div className="flex items-center flex-wrap gap-2">
                <div className="flex items-center justify-center shrink-0 rounded-full bg-accent/60 border border-border size-10">
                  <img
                    src={toAbsoluteUrl(`/media/brand-logos/${item.logo}`)}
                    className="size-6"
                    alt={t(item.title)}
                  />
                </div>

                <div className="flex flex-col">
                  <a
                    href="#"
                    className="text-sm font-semibold text-mono hover:text-primary-active"
                  >
                    {t(item.title)}
                  </a>
                  <span className="text-xs font-medium text-secondary-foreground">
                    {t(item.description)}
                  </span>
                </div>
              </div>
              <Switch defaultChecked={item.checkbox} size="sm"></Switch>
            </div>
          ))}
        </div>
        <div className="grid p-5 border-t border-t-border">
          <Button asChild variant="outline" size="sm">
            <Link href="/account/api-keys">{t('topbar.apps.go_to_apps')}</Link>
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
