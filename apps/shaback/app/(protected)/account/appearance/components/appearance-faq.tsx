'use client';

import { useTranslation } from 'react-i18next';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface AppearanceFaqItem {
  title: string;
  text: string;
}

export type AppearanceFaqItems = Array<AppearanceFaqItem>;

// `t` is threaded in because this list is built outside the component; calling
// t() at module scope would freeze the strings at import time.
const getAppearanceFaqItems = (
  t: (key: string) => string,
): AppearanceFaqItems => [
  {
    title: t('account.appearance.faq.items.changeTheme.title'),
    text: t('account.appearance.faq.items.changeTheme.text'),
  },
  {
    title: t('account.appearance.faq.items.customLogo.title'),
    text: t('account.appearance.faq.items.customLogo.text'),
  },
  {
    title: t('account.appearance.faq.items.transparentSidebar.title'),
    text: t('account.appearance.faq.items.transparentSidebar.text'),
  },
  {
    title: t('account.appearance.faq.items.settingsSync.title'),
    text: t('account.appearance.faq.items.settingsSync.text'),
  },
  {
    title: t('account.appearance.faq.items.disableBranding.title'),
    text: t('account.appearance.faq.items.disableBranding.text'),
  },
  {
    title: t('account.appearance.faq.items.brandColor.title'),
    text: t('account.appearance.faq.items.brandColor.text'),
  },
  {
    title: t('account.appearance.faq.items.accessibilityPurpose.title'),
    text: t('account.appearance.faq.items.accessibilityPurpose.text'),
  },
  {
    title: t('account.appearance.faq.items.performanceImpact.title'),
    text: t('account.appearance.faq.items.performanceImpact.text'),
  },
];

export function AppearanceFaq() {
  const { t } = useTranslation();

  const generateItems = () => {
    return (
      <Accordion type="single" collapsible>
        {getAppearanceFaqItems(t).map((item, index) => (
          <AccordionItem key={index} value={`item-${index}`}>
            <AccordionTrigger>{item.title}</AccordionTrigger>
            <AccordionContent>{item.text}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.appearance.faq.title')}</CardTitle>
      </CardHeader>
      <CardContent className="py-3">{generateItems()}</CardContent>
    </Card>
  );
}
