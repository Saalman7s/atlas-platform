'use client';

import { toAbsoluteUrl } from '@/lib/helpers';
import { Engage } from './engage';

interface Help2Card {
  title: string;
  description: string;
  actionLabel: string;
  actionUrl: string;
}

interface Help2Props {
  helpCenter?: Help2Card;
  support?: Help2Card;
}

export function Help2({ helpCenter, support }: Help2Props) {
  const defaultHelpCenter: Help2Card = {
    title: 'Questions ?',
    description:
      'Visit our Help Center for detailed assistance on billing, payments, and subscriptions.',
    actionLabel: 'Go to Help Center',
    actionUrl: '#',
  };

  const defaultSupport: Help2Card = {
    title: 'Contact Support',
    description:
      'Need assistance? Contact our support team for prompt, personalized help your queries & concerns.',
    actionLabel: 'Contact Support',
    actionUrl: 'https://devs.aatilis.ir/unresolved',
  };

  const help = helpCenter ?? defaultHelpCenter;
  const supportCard = support ?? defaultSupport;

  return (
    <div className="grid lg:grid-cols-2 gap-5 lg:gap-7.5">
      <Engage
        title={help.title}
        description={help.description}
        image={
          <>
            <img
              src={toAbsoluteUrl('/media/illustrations/29.svg')}
              className="dark:hidden max-h-[150px]"
              alt="image"
            />
            <img
              src={toAbsoluteUrl('/media/illustrations/29-dark.svg')}
              className="light:hidden max-h-[150px]"
              alt="image"
            />
          </>
        }
        more={{ title: help.actionLabel, url: help.actionUrl }}
      />
      <Engage
        title={supportCard.title}
        description={supportCard.description}
        image={
          <>
            <img
              src={toAbsoluteUrl('/media/illustrations/31.svg')}
              className="dark:hidden max-h-[150px]"
              alt="image"
            />
            <img
              src={toAbsoluteUrl('/media/illustrations/31-dark.svg')}
              className="light:hidden max-h-[150px]"
              alt="image"
            />
          </>
        }
        more={{ title: supportCard.actionLabel, url: supportCard.actionUrl }}
      />
    </div>
  );
}
