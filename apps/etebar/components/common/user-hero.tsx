// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/components/user-hero.tsx

import { ReactNode } from 'react';
import Link from 'next/link';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Container } from '@/components/common/container';
import { KeenIcon } from '@/components/ui/keenicons';
import { Badge } from '@/components/ui/badge';

export interface UserHeroInfo {
  email?: string;
  label?: string;
  icon?: string;
}

export interface UserHeroProps {
  image?: ReactNode;
  name?: string;
  badges?: { label: string; value: string }[];
  info: UserHeroInfo[];
}

export function UserHero({ image, name, badges, info }: UserHeroProps) {
  return (
    <div
      className="bg-center bg-cover bg-no-repeat hero-bg"
      style={{ backgroundImage: `url('${toAbsoluteUrl('/media/images/2600x1200/bg-1.png')}')` }}
    >
      <Container>
        <div className="flex flex-col items-center gap-2 lg:gap-3.5 py-4 lg:pt-5 lg:pb-10">
          {image}
          <div className="flex flex-col items-center gap-1.5">
            <div className="text-lg leading-5 font-semibold text-mono">{name}</div>
            {badges && badges.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2">
                {badges.map((badge, index) => (
                  <Badge key={index} variant="secondary" className="gap-1.5 px-2 py-0.5">
                    <span className="text-xs">{badge.label}: {badge.value}</span>
                  </Badge>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-1 lg:gap-4.5 text-sm">
            {info.map((item, index) => (
              <div className="flex gap-1.25 items-center" key={index}>
                {item.icon && <KeenIcon icon={item.icon} className="text-base text-muted-foreground" />}
                {item.email ? (
                  <Link href={`mailto:${item.email}`} className="text-secondary-foreground font-medium hover:text-primary">
                    {item.email}
                  </Link>
                ) : (
                  <span className="text-secondary-foreground font-medium">{item.label}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </Container>
    </div>
  );
}
