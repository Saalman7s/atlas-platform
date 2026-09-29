'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { CheckCircle2 } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Container } from '@/components/common/container';

export interface ConnectStep {
  id: number;
  title: string;
  desc: string;
}

interface ConnectShellProps {
  title: string;
  description: string;
  logo: string;
  logoAlt: string;
  steps: ConnectStep[];
  activeStep: number;
  sidebar?: ReactNode;
  children: ReactNode;
}

export function ConnectShell({
  title,
  description,
  logo,
  logoAlt,
  steps,
  activeStep,
  sidebar,
  children,
}: ConnectShellProps) {
  const { t } = useTranslation();
  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text={title} />
          <ToolbarDescription>{description}</ToolbarDescription>
        </ToolbarHeading>
        <ToolbarActions>
          <Button asChild variant="outline">
            <Link href="/channels/connect">{t('channels.connectShell.back')}</Link>
          </Button>
        </ToolbarActions>
      </Toolbar>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
        <div className="xl:col-span-2 space-y-5">
          <Card>
            <CardHeader className="gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center size-12 rounded-xl border border-border bg-muted/40 overflow-hidden shrink-0">
                  <img
                    src={toAbsoluteUrl(`/media/brand-logos/${logo}`)}
                    className="size-full object-cover"
                    alt={logoAlt}
                  />
                </div>
                <div>
                  <h2 className="text-base font-semibold">{title}</h2>
                  <p className="text-sm text-muted-foreground">{description}</p>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <ConnectStepper steps={steps} activeStep={activeStep} />
              {children}
            </CardContent>
          </Card>
        </div>

        {sidebar && <div className="xl:col-span-1 space-y-5">{sidebar}</div>}
      </div>
    </Container>
  );
}

function ConnectStepper({
  steps,
  activeStep,
}: {
  steps: ConnectStep[];
  activeStep: number;
}) {
  const { t } = useTranslation();
  return (
    <>
      {/* Mobile: progress bar */}
      <div className="flex sm:hidden items-center gap-3 mb-5">
        <div className="flex gap-1.5 flex-1">
          {steps.map((s) => (
            <div
              key={s.id}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors',
                activeStep >= s.id ? 'bg-primary' : 'bg-border',
              )}
            />
          ))}
        </div>
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {t('channels.connectShell.stepIndicator', {
            current: activeStep,
            total: steps.length,
            title: steps[activeStep - 1]?.title,
          })}
        </span>
      </div>

      {/* Desktop: horizontal stepper */}
      <div className="hidden sm:flex items-center gap-0 mb-6">
        {steps.map((s, idx) => (
          <div key={s.id} className="flex items-center flex-1 min-w-0">
            <div
              className={cn(
                'flex items-center gap-2 rounded-lg px-3 py-2 border border-dashed w-full min-w-0',
                activeStep === s.id
                  ? 'border-primary bg-primary/5 text-primary'
                  : activeStep > s.id
                    ? 'border-success/50 bg-success/5 text-success'
                    : 'border-border text-muted-foreground',
              )}
            >
              <span className="shrink-0">
                {activeStep > s.id ? (
                  <CheckCircle2 className="size-4" />
                ) : (
                  <span
                    className={cn(
                      'flex items-center justify-center size-5 rounded-full border text-xs font-bold',
                      activeStep === s.id
                        ? 'border-primary text-primary'
                        : 'border-muted-foreground/40 text-muted-foreground',
                    )}
                  >
                    {s.id}
                  </span>
                )}
              </span>
              <div className="text-start min-w-0">
                <div className="text-xs font-semibold leading-tight truncate">
                  {s.title}
                </div>
                <div className="text-[10px] text-muted-foreground truncate hidden md:block">
                  {s.desc}
                </div>
              </div>
            </div>
            {idx < steps.length - 1 && (
              <div className="h-px w-4 bg-border shrink-0 mx-1" />
            )}
          </div>
        ))}
      </div>
    </>
  );
}
