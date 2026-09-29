'use client';

import { useTranslation } from 'react-i18next';
import { ConnectPlaceholderPage } from '../../components/connect-placeholder-page';

export default function AparatChannelPage() {
  const { t } = useTranslation();
  const fields = [
    {
      name: 'api_token',
      label: t('channels.platforms.aparat.connect.fields.apiToken.label'),
      placeholder: t('channels.platforms.aparat.connect.fields.apiToken.placeholder'),
      type: 'password' as const,
      required: true,
    },
    {
      name: 'username',
      label: t('channels.platforms.aparat.connect.fields.username.label'),
      placeholder: t('channels.platforms.aparat.connect.fields.username.placeholder'),
      type: 'text' as const,
      required: true,
    },
    {
      name: 'notes',
      label: t('channels.platforms.genericConnectFields.notes.label'),
      placeholder: t('channels.platforms.aparat.connect.fields.notes.placeholder'),
      type: 'textarea' as const,
    },
  ];

  return (
    <ConnectPlaceholderPage
      title={t('channels.platforms.aparat.connect.title')}
      description={t('channels.platforms.aparat.connect.description')}
      logo="aparat.svg"
      fields={fields}
    />
  );
}
