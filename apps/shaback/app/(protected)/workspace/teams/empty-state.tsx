// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/team-starter/content.tsx
'use client';

import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Starter } from '@/components/common/starter';
import { toAbsoluteUrl } from '@/lib/helpers';

interface TeamsEmptyStateProps {
  onCreate: () => void;
}

export function TeamsEmptyState({ onCreate }: TeamsEmptyStateProps) {
  const { t } = useTranslation();

  return (
    <div className="grid gap-5 lg:gap-7.5">
      <Starter
        image={
          <Fragment>
            <img
              src={toAbsoluteUrl('/media/illustrations/32.svg')}
              className="dark:hidden max-h-[230px]"
              alt={t('workspace.teams.emptyState.illustrationAlt')}
            />
            <img
              src={toAbsoluteUrl('/media/illustrations/32-dark.svg')}
              className="light:hidden max-h-[230px]"
              alt={t('workspace.teams.emptyState.illustrationAlt')}
            />
          </Fragment>
        }
        title={t('workspace.teams.emptyState.title')}
        subTitle={
          <Fragment>
            {t('workspace.teams.emptyState.subtitleLine1')}
            <br />
            {t('workspace.teams.emptyState.subtitleLine2')}
          </Fragment>
        }
        engage={{
          onClick: onCreate,
          label: t('workspace.teams.emptyState.createButton'),
          btnColor: 'btn-primary',
        }}
      />
    </div>
  );
}
