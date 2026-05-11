import { Fragment } from 'react';
import Link from 'next/link';
import { AvatarGroup } from '@/partials/common/avatar-group';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';

interface IEntryCalloutProps {
  className: string;
  summary?: {
    sitesTotal?: number;
    domainsTotal?: number;
    subscription?: {
      plan?: string;
      sitesLimit?: number;
    } | null;
  };
}

const EntryCallout = ({ className, summary }: IEntryCalloutProps) => {
  const plan = summary?.subscription?.plan || 'BASIC';
  const siteLimit = summary?.subscription?.sitesLimit ?? 0;
  const sitesTotal = summary?.sitesTotal ?? 0;
  const domainsTotal = summary?.domainsTotal ?? 0;

  return (
    <Fragment>
      <style>
        {`
          .entry-callout-bg {
            background-image: url('${toAbsoluteUrl('/media/images/2600x1600/2.png')}');
          }
          .dark .entry-callout-bg {
            background-image: url('${toAbsoluteUrl('/media/images/2600x1600/2-dark.png')}');
          }
        `}
      </style>

      <Card className={`h-full ${className}`}>
        <CardContent className="p-10 bg-[length:80%] rtl:[background-position:-70%_25%] [background-position:175%_25%] bg-no-repeat entry-callout-bg">
          <div className="flex flex-col justify-center gap-4">
            <AvatarGroup
              size="size-10"
              group={[
                { filename: '300-4.png' },
                { filename: '300-1.png' },
                { filename: '300-2.png' },
                {
                  fallback: 'S',
                  variant: 'text-white text-xs ring-background bg-green-500',
                },
              ]}
            />
            <h2 className="text-xl font-semibold text-mono">
              Control Your Hosting Stack <br />
              the{' '}
              <Button mode="link" asChild className="text-xl font-semibold">
                <Link href="/dashboard/sites">Aatilis Panel</Link>
              </Button>
            </h2>
            <p className="text-sm font-normal text-secondary-foreground leading-5.5">
              Plan: {plan} | Sites: {sitesTotal}/{siteLimit || 'Unlimited'} | Domains: {domainsTotal}
              <br />
              Your backend data is now rendered directly in the <br />
              original Metronic callout block.
            </p>
          </div>
        </CardContent>
        <CardFooter className="justify-center">
          <Button mode="link" underlined="dashed" asChild>
            <Link href="/dashboard/domains">Open Domain Manager</Link>
          </Button>
        </CardFooter>
      </Card>
    </Fragment>
  );
};

export { EntryCallout, type IEntryCalloutProps };
