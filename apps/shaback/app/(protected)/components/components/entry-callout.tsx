'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PlusCircle, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface IEntryCalloutProps {
  className?: string;
}

const EntryCallout = ({ className }: IEntryCalloutProps) => {
  const { t } = useTranslation();
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const checkDarkMode = () => {
      setIsDark(document.documentElement.classList.contains('dark'));
    };

    checkDarkMode();

    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  const bgImage = isDark
    ? toAbsoluteUrl('/media/images/2600x1600/bg-1-dark.png')
    : toAbsoluteUrl('/media/images/2600x1600/bg-1.png');

  return (
    <Card className={`h-full ${className}`}>
      <CardContent
        className="p-10 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url('${bgImage}')` }}
      >
        <div className="flex flex-col justify-center gap-6">
          <div className="flex gap-3">
            <div className="flex items-center justify-center size-12 rounded-lg bg-primary/10">
              <Send className="text-primary" size={24} />
            </div>
          </div>

          <h2 className="text-2xl font-semibold text-mono">
            {t('dashboard.welcome.title')}
          </h2>

          <p className="text-sm font-normal text-secondary-foreground leading-5.5">
            {t('dashboard.welcome.description')}
          </p>

          <p className="text-sm font-normal text-secondary-foreground leading-5.5">
            {t('dashboard.welcome.description2')}
          </p>

          <div className="flex gap-3 flex-wrap">
            <Button asChild size="sm">
              <Link href="/posts/create">
                <PlusCircle size={16} className="me-2" />
                {t('dashboard.welcome.create_post')}
              </Link>
            </Button>
            <Button variant="outline" asChild size="sm">
              <Link href="/channels">
                {t('dashboard.welcome.manage_channels')}
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export { EntryCallout, type IEntryCalloutProps };
