'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { LogOut, SquareDashedMousePointer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';

interface IIntegrationProps {
  logo: string;
  path: string;
  name: string;
  nameEn?: string;
  description: string;
  actions: ReactNode;
}

const CardIntegration = ({
  logo,
  path,
  name,
  nameEn,
  description,
  actions,
}: IIntegrationProps) => {
  const { t } = useTranslation();
  return (
    <Card>
      <CardContent className="p-5 lg:p-7.5">
        <div className="flex items-center justify-between mb-3 lg:mb-5">
          <div className="flex items-center gap-3">
            <img
              src={toAbsoluteUrl(`/media/brand-logos/${logo}`)}
              className="h-11 shrink-0"
              alt="image"
            />
            <div className="flex flex-col gap-0.5">
              <Link
                href={path}
                className="text-base font-semibold text-mono hover:text-primary-active leading-tight"
              >
                {name}
              </Link>
              {nameEn && (
                <span className="text-xs text-muted-foreground leading-tight">{nameEn}</span>
              )}
            </div>
          </div>
          <div className="btn btn-sm btn-icon btn-clear btn-light">
            <LogOut size={16} />
          </div>
        </div>
        <div className="flex flex-col gap-1 lg:gap-2.5">
          <span className="text-sm text-secondary-foreground">
            {description}
          </span>
        </div>
      </CardContent>
      <CardFooter className="justify-between items-center py-3.5">
        <Button asChild variant="outline">
          <Link href={path}>
            <SquareDashedMousePointer size={16} />
          <span className="ms-2">{t('partials.cardIntegration.connect')}</span>
          </Link>
        </Button>
        <div className="flex items-center gap-2.5">{actions}</div>
      </CardFooter>
    </Card>
  );
};

export { CardIntegration, type IIntegrationProps };
