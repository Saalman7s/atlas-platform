'use client';

import { useTranslation } from 'react-i18next';
import { ComingSoonOverlay } from '@/components/common/coming-soon-overlay';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { toAbsoluteUrl } from '@/lib/helpers';
import { AvatarGroup } from '@/app/components/partials/common/avatar-group';
import { MapPin, Users } from 'lucide-react';
import Link from 'next/link';

const TeamMeeting = () => {
  const { t } = useTranslation();

  return (
    <ComingSoonOverlay>
      <Card className="h-full">
        <CardContent className="grow lg:p-7.5 lg:pt-6 p-5">
          <div className="flex items-center justify-between flex-wrap gap-5 mb-7.5">
            <div className="flex flex-col gap-1">
              <span className="text-xl font-semibold text-mono">
                {t('components.teamMeeting.title')}
              </span>
              <span className="text-sm font-semibold text-foreground">
                {t('components.teamMeeting.time')}
              </span>
            </div>
            <img
              src={toAbsoluteUrl('/media/brand-logos/zoom.svg')}
              className="size-7"
              alt="image"
            />
          </div>
          <p className="text-sm font-normal text-foreground leading-5.5 mb-8">
            {t('components.teamMeeting.description')}
          </p>
          <div className="flex rounded-lg bg-accent/50 gap-10 p-5">
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-1.5 text-sm font-normal text-foreground">
                <MapPin size={16} className="text-base text-muted-foreground" />
                {t('components.teamMeeting.location.label')}
              </div>
              <div className="text-sm font-medium text-foreground pt-1.5">
                {t('components.teamMeeting.location.value')}
              </div>
            </div>
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-1.5 text-sm font-normal text-foreground">
                <Users size={16} className="text-base text-muted-foreground" />
                {t('components.teamMeeting.team.label')}
              </div>
              <AvatarGroup
                size="size-[30px]"
                group={[
                  { filename: '300-4.png' },
                  { filename: '300-1.png' },
                  { filename: '300-2.png' },
                  {
                    fallback: '+10',
                    variant: 'text-white border-success-soft bg-green-500',
                  },
                ]}
              />
            </div>
          </div>
        </CardContent>
        <CardFooter className="justify-center">
          <Button mode="link" underlined="dashed" asChild>
            <Link href="#">{t('components.teamMeeting.joinButton')}</Link>
          </Button>
        </CardFooter>
      </Card>
    </ComingSoonOverlay>
  );
};

export { TeamMeeting };
