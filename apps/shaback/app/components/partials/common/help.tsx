'use client';

import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { useSupport } from '@/lib/hooks/use-support';
import { Engage } from './engage';

export function Help() {
  const { t } = useTranslation();
  const { openSupport } = useSupport();

  return (
    <div className="grid lg:grid-cols-2 gap-5 lg:gap-7.5">
      <Engage
       title={t('partials.help.helpCenter.title')}
        description={t('partials.help.helpCenter.description')}
       image={
          <>
            <img
              src={toAbsoluteUrl('/media/illustrations/2.svg')}
              className="dark:hidden max-h-[150px]"
              alt="image"
            />
            <img
              src={toAbsoluteUrl('/media/illustrations/2-dark.svg')}
              className="light:hidden max-h-[150px]"
              alt="image"
            />
          </>
        }
        more={{ title: t('partials.help.helpCenter.moreTitle'), url: '#' }}
      />
      <Engage
       title={t('partials.help.contactSupport.title')}
        description={t('partials.help.contactSupport.description')}
       image={
          <>
            <img
              src={toAbsoluteUrl('/media/illustrations/4.svg')}
              className="dark:hidden max-h-[150px]"
              alt="image"
            />
            <img
              src={toAbsoluteUrl('/media/illustrations/4-dark.svg')}
              className="light:hidden max-h-[150px]"
              alt="image"
            />
          </>
        }
        more={{
          title: t('partials.help.contactSupport.title'),
          url: '#',
          onClick: openSupport,
        }}
      />
    </div>
  );
}
