'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { EllipsisVertical, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ComingSoonOverlay } from '@/components/common/coming-soon-overlay';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// First letter of each whitespace-separated name part, joined with dots.
function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0))
    .join('.');
}

// Placeholder rows shown behind the coming-soon overlay; built per render so
// the sample names follow the active language.
function getDemoContributors(t: (key: string) => string) {
  return [
    {
      name: t('account.profile.contributors.demo.person1'),
      subs: t('account.profile.contributors.demo.person1Subs'),
    },
    {
      name: t('account.profile.contributors.demo.person2'),
      subs: t('account.profile.contributors.demo.person2Subs'),
    },
    {
      name: t('account.profile.contributors.demo.person3'),
      subs: t('account.profile.contributors.demo.person3Subs'),
    },
    {
      name: t('account.profile.contributors.demo.person4'),
      subs: t('account.profile.contributors.demo.person4Subs'),
    },
  ];
}

const Contributors = () => {
  const { t } = useTranslation();
  const demoContributors = getDemoContributors(t);

  return (
    <ComingSoonOverlay>
      <Card>
        <CardHeader className="gap-2">
          <CardTitle>{t('account.profile.contributors.title')}</CardTitle>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon">
                <EllipsisVertical />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[175px]" side="bottom" align="end">
              <DropdownMenuItem asChild>
                <Link href="/account/invite">
                  <UserPlus className="size-4" />
                  <span>{t('account.profile.contributors.inviteFriends')}</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2 lg:gap-5">
            {demoContributors.map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="flex items-center grow gap-2.5">
                  <div className="size-9 rounded-full bg-muted flex items-center justify-center text-xs font-bold shrink-0">
                    {initialsOf(item.name)}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-mono mb-px">{item.name}</span>
                    <span className="text-xs font-semibold text-secondary-foreground">
                      {t('account.profile.contributors.subscribers', {
                        count: item.subs,
                      })}
                    </span>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" mode="icon">
                      <EllipsisVertical />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-[150px]" side="bottom" align="end">
                    <DropdownMenuItem>
                      <span>{t('account.profile.contributors.viewProfile')}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <span>{t('account.profile.contributors.sendMessage')}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
        </CardContent>
        <CardFooter className="justify-center">
          <Button mode="link" underlined="dashed" asChild>
            <Link href="/account/invite">
              {t('account.profile.contributors.inviteFriends')}
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </ComingSoonOverlay>
  );
};

export { Contributors };
