// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/plain/components/getting-started.tsx
'use client';

import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Starter } from '@/components/common/starter';
import { toAbsoluteUrl } from '@/lib/helpers';

export function WorkspaceEmptyState() {
  const { t } = useTranslation();

  return (
    <Starter
      image={
        <Fragment>
          <img
            src={toAbsoluteUrl('/media/illustrations/11.svg')}
            className="dark:hidden max-h-[230px]"
            alt={t('workspace.emptyState.illustrationAlt')}
          />
          <img
            src={toAbsoluteUrl('/media/illustrations/11-dark.svg')}
            className="light:hidden max-h-[230px]"
            alt={t('workspace.emptyState.illustrationAlt')}
          />
        </Fragment>
      }
      title={t('workspace.emptyState.title')}
      subTitle={
        <Fragment>
          {t('workspace.emptyState.subtitleLine1')}
          <br />
          {t('workspace.emptyState.subtitleLine2')}
        </Fragment>
      }
      engage={{
        path: '/workspace/create',
        label: t('workspace.emptyState.createButton'),
        btnColor: 'btn-primary',
      }}
    />
  );
}
