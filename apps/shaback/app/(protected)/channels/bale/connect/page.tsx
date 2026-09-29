'use client';

import { useTranslation } from 'react-i18next';
import { ConnectPlaceholderPage } from '../../components/connect-placeholder-page';

export default function BaleChannelPage() {
  const { t } = useTranslation();
  const fields = [
    {
      name: 'api_token',
      label: t('channels.platforms.bale.connect.fields.apiToken.label'),
      placeholder: t('channels.platforms.bale.connect.fields.apiToken.placeholder'),
      type: 'password' as const,
      required: true,
    },
    {
      name: 'channel_id',
      label: t('channels.platforms.bale.connect.fields.channelId.label'),
      placeholder: t('channels.platforms.bale.connect.fields.channelId.placeholder'),
      type: 'text' as const,
      required: true,
    },
    {
      name: 'callback_url',
      label: t('channels.platforms.bale.connect.fields.callbackUrl.label'),
      placeholder: 'https://example.com/webhook',
      description: t('channels.platforms.bale.connect.fields.callbackUrl.description'),
      type: 'text' as const,
    },
    {
      name: 'notes',
      label: t('channels.platforms.genericConnectFields.notes.label'),
      placeholder: t('channels.platforms.bale.connect.fields.notes.placeholder'),
      type: 'textarea' as const,
    },
  ];

  return (
    <ConnectPlaceholderPage
      title={t('channels.platforms.bale.connect.title')}
      description={t('channels.platforms.bale.connect.description')}
      logo="bale.svg"
      fields={fields}
    />
  );
}
