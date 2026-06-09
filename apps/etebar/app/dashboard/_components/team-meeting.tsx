import Link from 'next/link';
import { AvatarGroup } from '@/components/partials/common/avatar-group';
import { MapPin, Users } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { formatNumber } from '@/lib/utils/format';

interface ITeamMeetingProps {
  installmentsCount: number;
  remainingAmount: number;
}

const TeamMeeting = ({ installmentsCount, remainingAmount }: ITeamMeetingProps) => {
  return (
    <Card className="h-full">
      <CardContent className="grow lg:p-7.5 lg:pt-6 p-5">
        <div className="flex items-center justify-between flex-wrap gap-5 mb-7.5">
          <div className="flex flex-col gap-1">
            <span className="text-xl font-semibold text-mono">
              خلاصه اقساط
            </span>
            <span className="text-sm font-semibold text-foreground">
              وضعیت فعلی
            </span>
          </div>
          <img
            src={toAbsoluteUrl('/media/brand-logos/zoom.svg')}
            className="size-7"
            alt="image"
          />
        </div>
        <div className="flex rounded-lg bg-accent/50 gap-10 p-5">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-1.5 text-sm font-normal text-foreground">
              <MapPin size={16} className="text-base text-muted-foreground" />
              تعداد اقساط
            </div>
            <div className="text-sm font-medium text-foreground pt-1.5">
              {formatNumber(installmentsCount)}
            </div>
          </div>
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-1.5 text-sm font-normal text-foreground">
              <Users size={16} className="text-base text-muted-foreground" />
              مانده اقساط
            </div>
            <div className="text-sm font-medium text-foreground pt-1.5">
              {formatNumber(remainingAmount)} ﷼
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="justify-center">
        <Button mode="link" underlined="dashed" asChild>
          <Link href="/dashboard/installments">مشاهده همه اقساط</Link>
        </Button>
      </CardFooter>
    </Card>
  );
};

export { TeamMeeting, type ITeamMeetingProps };
