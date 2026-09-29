'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { EllipsisVertical, LayoutList, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ComingSoonOverlay } from '@/components/common/coming-soon-overlay';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// Placeholder rows shown behind the coming-soon overlay; built per render so
// the sample file names follow the active language.
function getDemoUploads(t: (key: string) => string) {
  return [
    {
      image: '/media/file-types/pdf.svg',
      desc: t('account.profile.recentUploads.demo.file1Name'),
      date: t('account.profile.recentUploads.demo.file1Meta'),
    },
    {
      image: '/media/file-types/doc.svg',
      desc: t('account.profile.recentUploads.demo.file2Name'),
      date: t('account.profile.recentUploads.demo.file2Meta'),
    },
    {
      image: '/media/file-types/js.svg',
      desc: t('account.profile.recentUploads.demo.file3Name'),
      date: t('account.profile.recentUploads.demo.file3Meta'),
    },
    {
      image: '/media/file-types/ai.svg',
      desc: t('account.profile.recentUploads.demo.file4Name'),
      date: t('account.profile.recentUploads.demo.file4Meta'),
    },
  ];
}

const RecentUploads = () => {
  const { t } = useTranslation();
  const demoUploads = getDemoUploads(t);

  return (
    <ComingSoonOverlay>
      <Card>
        <CardHeader>
          <CardTitle>{t('account.profile.recentUploads.title')}</CardTitle>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon">
                <EllipsisVertical />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[175px]" side="bottom" align="end">
              <DropdownMenuItem asChild>
                <Link href="#">
                  <LayoutList className="size-4" />
                  <span>{t('account.profile.recentUploads.allFiles')}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="#">
                  <Upload className="size-4" />
                  <span>{t('account.profile.recentUploads.upload')}</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2.5 lg:gap-5">
            {demoUploads.map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="flex items-center grow gap-2.5">
                  <img
                    src={item.image}
                    className="size-8"
                    alt={item.desc}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                  />
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-mono cursor-pointer hover:text-primary mb-px">
                      {item.desc}
                    </span>
                    <span className="text-xs text-secondary-foreground">{item.date}</span>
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
                      <span>{t('account.profile.recentUploads.view')}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <span>{t('account.profile.recentUploads.download')}</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive">
                      <span>{t('account.profile.recentUploads.delete')}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
        </CardContent>
        <CardFooter className="justify-center">
          <Button mode="link" underlined="dashed" asChild>
            <Link href="#">{t('account.profile.recentUploads.allFiles')}</Link>
          </Button>
        </CardFooter>
      </Card>
    </ComingSoonOverlay>
  );
};

export { RecentUploads };
