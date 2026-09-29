'use client';

import { useTranslation } from 'react-i18next';
import { ConnectPlaceholderPage } from '../../components/connect-placeholder-page';

export default function GapChannelPage() {
  const { t } = useTranslation();
  const fields = [
    {
      name: 'api_token',
      label: t('channels.platforms.gap.connect.fields.apiToken.label'),
      placeholder: t('channels.platforms.genericConnectFields.accessTokenPlaceholder'),
      type: 'password' as const,
      required: true,
    },
    {
      name: 'channel_id',
      label: t('channels.platforms.genericConnectFields.channelId.label'),
      placeholder: t('channels.platforms.genericConnectFields.channelId.placeholder'),
      type: 'text' as const,
      required: true,
    },
    {
      name: 'notes',
      label: t('channels.platforms.genericConnectFields.notes.label'),
      placeholder: t('channels.platforms.genericConnectFields.notes.placeholderSupplementary'),
      type: 'textarea' as const,
    },
  ];

  return (
    <ConnectPlaceholderPage
      title={t('channels.platforms.gap.connect.title')}
      description={t('channels.platforms.gap.connect.description')}
      logo="gap.svg"
      fields={fields}
    />
  );
}
