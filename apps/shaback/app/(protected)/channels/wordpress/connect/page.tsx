'use client';

import { useTranslation } from 'react-i18next';
import { ConnectPlaceholderPage } from '../../components/connect-placeholder-page';

export default function WordPressChannelPage() {
  const { t } = useTranslation();
  const fields = [
    {
      name: 'site_url',
      label: t('channels.platforms.wordpress.connect.fields.siteUrl.label'),
      placeholder: 'https://example.com',
      type: 'text' as const,
      required: true,
    },
    {
      name: 'username',
      label: t('channels.platforms.wordpress.connect.fields.username.label'),
      placeholder: t('channels.platforms.wordpress.connect.fields.username.placeholder'),
      type: 'text' as const,
      required: true,
    },
    {
      name: 'app_password',
      label: t('channels.platforms.wordpress.connect.fields.appPassword.label'),
      placeholder: t('channels.platforms.wordpress.connect.fields.appPassword.placeholder'),
      type: 'password' as const,
      required: true,
    },
    {
      name: 'default_category',
      label: t('channels.platforms.wordpress.connect.fields.defaultCategory.label'),
      placeholder: t('channels.platforms.wordpress.connect.fields.defaultCategory.placeholder'),
      type: 'select' as const,
      options: [
        { value: 'news', label: t('channels.platforms.wordpress.connect.categories.news') },
        { value: 'blog', label: t('channels.platforms.wordpress.connect.categories.blog') },
        { value: 'product', label: t('channels.platforms.wordpress.connect.categories.product') },
      ],
    },
    {
      name: 'notes',
      label: t('channels.platforms.genericConnectFields.notes.label'),
      placeholder: t('channels.platforms.wordpress.connect.fields.notes.placeholder'),
      type: 'textarea' as const,
    },
  ];

  return (
    <ConnectPlaceholderPage
      title={t('channels.platforms.wordpress.connect.title')}
      description={t('channels.platforms.wordpress.connect.description')}
      logo="wordpress.svg"
      fields={fields}
    />
  );
}
