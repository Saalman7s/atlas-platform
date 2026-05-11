import Link from 'next/link';
import { AvatarGroup } from '@/partials/common/avatar-group';
import { MapPin, Users } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';

interface ITeamMeetingProps {
  nextEvents?: {
    subscriptionExpiry?: string | null;
    nextDomainExpiry?: {
      domain: string;
      expiresAt: string | Date | null;
    } | null;
  };
}

const formatDate = (value?: string | Date | null) => {
  if (!value) return 'No date';
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(date);
};

const TeamMeeting = ({ nextEvents }: ITeamMeetingProps) => {
  const nextDomain = nextEvents?.nextDomainExpiry;
  const subscriptionExpiry = nextEvents?.subscriptionExpiry;

  return (
    <Card className="h-full">
      <CardContent className="grow lg:p-7.5 lg:pt-6 p-5">
        <div className="flex items-center justify-between flex-wrap gap-5 mb-7.5">
          <div className="flex flex-col gap-1">
            <span className="text-xl font-semibold text-mono">
              Upcoming Tasks
            </span>
            <span className="text-sm font-semibold text-foreground">
              Panel automation queue
            </span>
          </div>
          <img
            src={toAbsoluteUrl('/media/brand-logos/zoom.svg')}
            className="size-7"
            alt="image"
          />
        </div>
        <p className="text-sm font-normal text-foreground leading-5.5 mb-8">
          Monitor the next renewal events and keep your hosting <br />
          resources healthy. This card mirrors your real backend <br />
          events without changing the template layout.
        </p>
        <div className="flex rounded-lg bg-accent/50 gap-10 p-5">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-1.5 text-sm font-normal text-foreground">
              <MapPin size={16} className="text-base text-muted-foreground" />
              Next Domain
            </div>
            <div className="text-sm font-medium text-foreground pt-1.5">
              {nextDomain
                ? `${nextDomain.domain} (${formatDate(nextDomain.expiresAt)})`
                : 'No expiring domain'}
            </div>
          </div>
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-1.5 text-sm font-normal text-foreground">
              <Users size={16} className="text-base text-muted-foreground" />
              Subscription
            </div>
            <AvatarGroup
              size="size-[30px]"
              group={[
                { filename: '300-4.png' },
                { filename: '300-1.png' },
                { filename: '300-2.png' },
                {
                  fallback: formatDate(subscriptionExpiry),
                  variant: 'text-white border-success-soft bg-green-500',
                },
              ]}
            />
          </div>
        </div>
      </CardContent>
      <CardFooter className="justify-center">
        <Button mode="link" underlined="dashed" asChild>
          <Link href="/dashboard/settings">Manage Renewals</Link>
        </Button>
      </CardFooter>
    </Card>
  );
};

export { TeamMeeting, type ITeamMeetingProps };
