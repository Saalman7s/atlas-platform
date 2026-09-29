'use client';

import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { CardIntegration } from '@/app/components/partials/cards';
import { Switch } from '@/components/ui/switch';

interface IIntegrationsItem {
  logo: string;
  path: string;
  name: string;
  nameEn?: string;
  description: string;
  actions: ReactNode;
  isAvailable: boolean;
}
type IIntegrationsItems = Array<IIntegrationsItem>;

const ConnectChannelContent = () => {
  const { t } = useTranslation();
  const items: IIntegrationsItems = [
    {
      logo: 'eitaa.svg',
      path: '/channels/eitaa/connect',
      name: t('channels.connectContent.items.eitaa.name'),
      nameEn: 'Eitaa',
      description: t('channels.connectContent.items.eitaa.description'),
      actions: <Switch id="integration-eitaa" size="sm" />,
      isAvailable: true,
    },
    {
      logo: 'rubika.svg',
      path: '/channels/rubika/connect',
      name: t('channels.connectContent.items.rubika.name'),
      nameEn: 'Rubika',
      description: t('channels.connectContent.items.rubika.description'),
      actions: <Switch id="integration-rubika" size="sm" />,
      isAvailable: true,
    },
    {
      logo: 'bale.svg',
      path: '/channels/bale/connect',
      name: t('channels.connectContent.items.bale.name'),
      nameEn: 'Bale',
      description: t('channels.connectContent.items.bale.description'),
      actions: <Switch id="integration-bale" size="sm" disabled />,
      isAvailable: false,
    },
    {
      logo: 'gap.svg',
      path: '/channels/gap/connect',
      name: t('channels.connectContent.items.gap.name'),
      nameEn: 'Gap',
      description: t('channels.connectContent.items.gap.description'),
      actions: <Switch id="integration-gap" size="sm" disabled />,
      isAvailable: false,
    },
    {
      logo: 'igap.svg',
      path: '/channels/igap/connect',
      name: t('channels.connectContent.items.igap.name'),
      nameEn: 'iGap',
      description: t('channels.connectContent.items.igap.description'),
      actions: <Switch id="integration-igap" size="sm" disabled />,
      isAvailable: false,
    },
    {
      logo: 'soroush-plus.svg',
      path: '/channels/soroush/connect',
      name: t('channels.connectContent.items.soroush.name'),
      nameEn: 'Soroush Plus',
      description: t('channels.connectContent.items.soroush.description'),
      actions: <Switch id="integration-soroush" size="sm" disabled />,
      isAvailable: false,
    },
    {
      logo: 'aparat.svg',
      path: '/channels/aparat/connect',
      name: t('channels.connectContent.items.aparat.name'),
      nameEn: 'Aparat',
      description: t('channels.connectContent.items.aparat.description'),
      actions: <Switch id="integration-aparat" size="sm" disabled />,
      isAvailable: false,
    },
    {
      logo: 'wordpress.svg',
      path: '/channels/wordpress/connect',
      name: t('channels.connectContent.items.wordpress.name'),
      nameEn: 'WordPress',
      description: t('channels.connectContent.items.wordpress.description'),
      actions: <Switch id="integration-wordpress" size="sm" disabled />,
      isAvailable: false,
    },
  ];

  const renderItem = (item: IIntegrationsItem, index: number) => {
    const cardPath = item.isAvailable ? item.path : '#';
    return (
      <div key={index} className="relative">
        <div className={item.isAvailable ? '' : 'pointer-events-none select-none'}>
          <CardIntegration
            logo={item.logo}
            path={cardPath}
            name={item.name}
            nameEn={item.nameEn}
            description={item.description}
            actions={item.actions}
          />
        </div>
        {!item.isAvailable && (
          <div className="absolute inset-0 rounded-xl bg-background/30 backdrop-blur-[1px] flex items-center justify-center">
            <span className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium text-foreground">
              {t('channels.connectContent.comingSoon')}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div id="integrations_cards">
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-7.5">
        {items.map((item, index) => {
          return renderItem(item, index);
        })}
      </div>
    </div>
  );
};

export {
  ConnectChannelContent,
  type IIntegrationsItem,
  type IIntegrationsItems,
};
